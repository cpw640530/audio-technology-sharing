import { useMemo, useState } from "react";
import type { Language, LocalizedText } from "../content/knowledge";
import { traditional } from "../content/traditional";
import "./CodecResidualCase.css";

type Vector = readonly [number, number];

const localize = (zh: string, en: string, ja: string, ko: string): LocalizedText => ({
  zh,
  "zh-Hant": traditional(zh),
  en,
  ja,
  ko,
});

const copy = {
  title: localize("两级残差向量量化（RVQ）", "Two-stage residual vector quantization (RVQ)", "2段の残差ベクトル量子化（RVQ）", "2단계 잔차 벡터 양자화(RVQ)"),
  badge: localize("二维教学码本", "2-D teaching codebooks", "二次元の教材用コードブック", "2차원 교육용 코드북"),
  intro: localize(
    "把一个二维 latent 向量送入两个小码本：第一层找输入的最近码字，第二层只量化剩下的残差，最后把两个码字相加重建。它用于观察索引和重建，不是可部署的 AI 编解码器。",
    "Send one 2-D latent vector through two tiny codebooks: level 1 finds the nearest codeword to the input, level 2 quantizes only the remaining residual, and reconstruction adds the two codewords. This is for inspecting indices and reconstruction, not a deployable AI codec.",
    "2次元の latent ベクトルを2つの小さなコードブックに通す。第1段は入力に最も近いコードワードを選び、第2段は残差だけを量子化し、最後に2つを足して再構成する。索引と再構成を観察する教材であり、実運用のAIコーデックではない。",
    "2차원 latent 벡터를 두 개의 작은 코드북에 통과시킨다. 1단계는 입력에 가장 가까운 코드워드를 고르고, 2단계는 남은 잔차만 양자화한 뒤 두 코드워드를 더해 재구성한다. 인덱스와 재구성을 살펴보는 교육용 장난감이며 배포용 AI 코덱이 아니다.",
  ),
  input: localize("输入向量", "Input vector", "入力ベクトル", "입력 벡터"),
  componentX: localize("分量 x₀", "Component x₀", "成分 x₀", "성분 x₀"),
  componentY: localize("分量 x₁", "Component x₁", "成分 x₁", "성분 x₁"),
  levelOne: localize("第 1 层：输入 → 最近码字", "Level 1: input -> nearest codeword", "第1段：入力 -> 最近のコードワード", "1단계: 입력 -> 최근접 코드워드"),
  levelTwo: localize("第 2 层：残差 → 最近码字", "Level 2: residual -> nearest codeword", "第2段：残差 -> 最近のコードワード", "2단계: 잔차 -> 최근접 코드워드"),
  nearest: localize("最近码字", "Nearest codeword", "最近コードワード", "최근접 코드워드"),
  residual: localize("残差 x - c₁", "Residual x - c₁", "残差 x - c₁", "잔차 x - c₁"),
  index: localize("索引", "Index", "索引", "인덱스"),
  codebook: localize("固定的 4 项小码本", "Fixed 4-entry codebooks", "固定の4項目の小さなコードブック", "고정된 4개 소형 코드북"),
  codebooks: localize("码本", "Codebooks", "コードブック", "코드북"),
  reconstruction: localize("重建：c₁ + c₂", "Reconstruction: c₁ + c₂", "再構成：c₁ + c₂", "재구성: c₁ + c₂"),
  error: localize("误差 x - 重建", "Error x - reconstruction", "誤差 x - 再構成", "오차 x - 재구성"),
  indices: localize("两层索引", "Two indices", "2段の索引", "두 인덱스"),
  nominalRate: localize("传一个向量需要几位？", "How many bits per vector?", "一つのベクトルに何ビット必要？", "벡터 하나에 몇 비트가 필요할까요?"),
  bitsPerIndex: localize("bit / 索引", "bits / index", "bit / 索引", "bit / 인덱스"),
  bitsPerVector: localize("bit / 向量", "bits / vector", "bit / ベクトル", "bit / 벡터"),
  rateFormula: localize("2 层 × log₂(4) = 4 bit / 向量", "2 levels x log2(4) = 4 bits / vector", "2段 x log2(4) = 4 bit / ベクトル", "2단계 x log2(4) = 벡터당 4비트"),
  rateNote: localize("4 bit 是一个向量的两个编号，还不是码率。假设每秒传 50 个向量，才得到 4 × 50 = 200 bit/s。这只计算定长索引，不含包头或辅助信息，也未做熵编码。", "Four bits cover both indices for one vector, not one second. At an assumed 50 vectors per second, the index payload would be 4 × 50 = 200 bit/s, before entropy coding and excluding headers and side information.", "4 bit は一つのベクトルの二つの番号に必要な量で、毎秒の値ではありません。仮に毎秒 50 ベクトルなら 4 × 50 = 200 bit/s です。固定長索引のみで、ヘッダーや付加情報、エントロピー符号化は含みません。", "4 bit는 1초가 아니라 벡터 하나의 두 번호에 필요한 양입니다. 초당 50개 벡터를 보낸다고 가정하면 4 × 50 = 200 bit/s입니다. 고정 길이 인덱스만 센 값으로 헤더와 부가 정보는 제외하며 엔트로피 부호화도 적용하지 않았습니다."),
  plotLabel: localize("二维码本平面", "2-D codebook plane", "2次元コードブック平面", "2차원 코드북 평면"),
  plotNote: localize("两轴都是特征坐标，不是时间和音量。试试 (1, −1)：第一级已精确命中，但这里的第二张小表没有零向量，必须选一项，反而会引入误差。", "Both axes are feature coordinates, not time and volume. Try (1, −1): the first stage is exact, but this second codebook has no zero vector. Having to choose an entry actually introduces an error.", "両軸は特徴の座標で、時間や音量ではありません。(1, −1) では一段目がぴったり一致しますが、この二段目の表にはゼロベクトルがなく、必ず一項選ぶため逆に誤差が生じます。", "두 축 모두 특징 좌표이며 시간이나 음량이 아닙니다. (1, −1)에서는 첫 단계가 정확하지만 여기서 쓰는 둘째 표에는 영벡터가 없습니다. 항목 하나를 반드시 골라야 해서 오히려 오차가 생깁니다."),
  inputPoint: localize("输入", "Input", "入力", "입력"),
  reconstructedPoint: localize("重建", "Reconstruction", "再構成", "재구성"),
  levelOnePoint: localize("第 1 层码字", "Level 1 codeword", "第1段コードワード", "1단계 코드워드"),
  levelTwoPoint: localize("第 2 层码字", "Level 2 codeword", "第2段コードワード", "2단계 코드워드"),
  inspect: localize("拖动分量，观察最近码字如何改变", "Move a component to inspect the nearest codeword", "成分を動かして最近コードワードの変化を確認", "성분을 움직여 최근접 코드워드 변화를 확인"),
} satisfies Record<string, LocalizedText>;

const levelOneCodebook: readonly Vector[] = [
  [-1, -1],
  [-1, 1],
  [1, -1],
  [1, 1],
];

const levelTwoCodebook: readonly Vector[] = [
  [-0.5, -0.5],
  [-0.5, 0.5],
  [0.5, -0.5],
  [0.5, 0.5],
];

const nominalBitsPerIndex = Math.log2(levelOneCodebook.length);
const nominalBitsPerVector = nominalBitsPerIndex * 2;

const squaredDistance = (a: Vector, b: Vector) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2;

const nearestCodeword = (target: Vector, codebook: readonly Vector[]) => {
  let index = 0;
  let distance = Number.POSITIVE_INFINITY;
  codebook.forEach((codeword, candidateIndex) => {
    const candidateDistance = squaredDistance(target, codeword);
    if (candidateDistance < distance) {
      index = candidateIndex;
      distance = candidateDistance;
    }
  });
  return { index, codeword: codebook[index], distance };
};

const subtract = (a: Vector, b: Vector): Vector => [a[0] - b[0], a[1] - b[1]];
const add = (a: Vector, b: Vector): Vector => [a[0] + b[0], a[1] + b[1]];

export type CodecResidualResult = {
  input: Vector;
  levelOneIndex: number;
  levelOneCodeword: Vector;
  residual: Vector;
  levelTwoIndex: number;
  levelTwoCodeword: Vector;
  reconstruction: Vector;
  error: Vector;
};

export function quantizeCodecResidual(input: Vector): CodecResidualResult {
  const levelOne = nearestCodeword(input, levelOneCodebook);
  const residual = subtract(input, levelOne.codeword);
  const levelTwo = nearestCodeword(residual, levelTwoCodebook);
  const reconstruction = add(levelOne.codeword, levelTwo.codeword);
  return {
    input,
    levelOneIndex: levelOne.index,
    levelOneCodeword: levelOne.codeword,
    residual,
    levelTwoIndex: levelTwo.index,
    levelTwoCodeword: levelTwo.codeword,
    reconstruction,
    error: subtract(input, reconstruction),
  };
}

const cleanZero = (value: number) => Math.abs(value) < 0.005 ? 0 : value;
const formatNumber = (value: number) => cleanZero(value).toFixed(2);
const formatVector = (vector: Vector) => `[${formatNumber(vector[0])}, ${formatNumber(vector[1])}]`;
const formatCodebook = (codebook: readonly Vector[]) => `{ ${codebook.map(formatVector).join("  ")} }`;

const PLOT_MIN = -1.5;
const PLOT_MAX = 1.5;
const plotPoint = (vector: Vector) => ({
  x: 30 + ((vector[0] - PLOT_MIN) / (PLOT_MAX - PLOT_MIN)) * 260,
  y: 188 - ((vector[1] - PLOT_MIN) / (PLOT_MAX - PLOT_MIN)) * 160,
});

export default function CodecResidualCase({ language }: { language: Language }) {
  const [inputX, setInputX] = useState(0.7);
  const [inputY, setInputY] = useState(-0.4);
  const result = useMemo(() => quantizeCodecResidual([inputX, inputY]), [inputX, inputY]);
  const inputPoint = plotPoint(result.input);
  const reconstructionPoint = plotPoint(result.reconstruction);
  const levelOnePoint = plotPoint(result.levelOneCodeword);
  const levelTwoPoint = plotPoint(result.levelTwoCodeword);
  const axisTicks = [-1, 0, 1];

  return (
    <section className="sound-topic-section codec-residual-case" data-testid="codec-residual-case" aria-labelledby="codec-residual-case-title">
      <div className="codec-residual-heading">
        <div>
          <span className="codec-residual-badge">{copy.badge[language]}</span>
          <h2 id="codec-residual-case-title">{copy.title[language]}</h2>
          <p>{copy.intro[language]}</p>
        </div>
        <strong className="codec-residual-mark" aria-hidden="true">RVQ</strong>
      </div>

      <div className="codec-residual-workbench">
        <div className="codec-residual-controls">
          <h3>{copy.input[language]}</h3>
          <p className="codec-residual-help">{copy.inspect[language]}</p>
          <label htmlFor="codec-residual-x">
            <span>{copy.componentX[language]} <output>{formatNumber(inputX)}</output></span>
            <input id="codec-residual-x" type="range" min="-1.25" max="1.25" step="0.05" value={inputX} onChange={event => setInputX(Number(event.target.value))} aria-label={copy.componentX[language]} />
          </label>
          <label htmlFor="codec-residual-y">
            <span>{copy.componentY[language]} <output>{formatNumber(inputY)}</output></span>
            <input id="codec-residual-y" type="range" min="-1.25" max="1.25" step="0.05" value={inputY} onChange={event => setInputY(Number(event.target.value))} aria-label={copy.componentY[language]} />
          </label>
          <div className="codec-residual-codebooks">
            <h4>{copy.codebooks[language]}</h4>
            <code>C₁ = {formatCodebook(levelOneCodebook)}</code>
            <code>C₂ = {formatCodebook(levelTwoCodebook)}</code>
          </div>
        </div>

        <div className="codec-residual-plot-wrap">
          <h3>{copy.plotLabel[language]}</h3>
          <svg className="codec-residual-plot" viewBox="0 0 320 220" role="img" aria-label={copy.plotLabel[language]}>
            <line className="codec-residual-axis" x1="30" x2="290" y1="188" y2="188" />
            <line className="codec-residual-axis" x1="30" x2="30" y1="28" y2="188" />
            {axisTicks.map(tick => {
              const x = plotPoint([tick, 0]).x;
              const y = plotPoint([0, tick]).y;
              return <g key={tick}><line className="codec-residual-grid" x1={x} x2={x} y1="28" y2="188" /><line className="codec-residual-grid" x1="30" x2="290" y1={y} y2={y} /><text x={x} y="204" textAnchor="middle">{tick}</text><text x="22" y={y + 4} textAnchor="end">{tick}</text></g>;
            })}
            {levelOneCodebook.map((point, index) => {
              const plotted = plotPoint(point);
              return <circle key={`c1-${index}`} className={`codec-residual-codepoint codec-residual-codepoint-one${index === result.levelOneIndex ? " selected" : ""}`} cx={plotted.x} cy={plotted.y} r={index === result.levelOneIndex ? 6 : 4} />;
            })}
            {levelTwoCodebook.map((point, index) => {
              const plotted = plotPoint(point);
              return <circle key={`c2-${index}`} className={`codec-residual-codepoint codec-residual-codepoint-two${index === result.levelTwoIndex ? " selected" : ""}`} cx={plotted.x} cy={plotted.y} r={index === result.levelTwoIndex ? 6 : 4} />;
            })}
            <line className="codec-residual-connection" x1={inputPoint.x} y1={inputPoint.y} x2={reconstructionPoint.x} y2={reconstructionPoint.y} />
            <circle className="codec-residual-point input" cx={inputPoint.x} cy={inputPoint.y} r="6" />
            <circle className="codec-residual-point reconstruction" cx={reconstructionPoint.x} cy={reconstructionPoint.y} r="6" />
            <circle className="codec-residual-point level-one" cx={levelOnePoint.x} cy={levelOnePoint.y} r="4" />
            <circle className="codec-residual-point level-two" cx={levelTwoPoint.x} cy={levelTwoPoint.y} r="4" />
          </svg>
          <ul className="codec-residual-legend">
            <li><span className="input" />{copy.inputPoint[language]}</li>
            <li><span className="reconstruction" />{copy.reconstructedPoint[language]}</li>
            <li><span className="level-one" />{copy.levelOnePoint[language]}</li>
            <li><span className="level-two" />{copy.levelTwoPoint[language]}</li>
          </ul>
          <p className="codec-residual-axis-note">{copy.plotNote[language]}</p>
        </div>
      </div>

      <div className="codec-residual-stages">
        <article>
          <h3>{copy.levelOne[language]}</h3>
          <p><span>{copy.input[language]}</span><code>{formatVector(result.input)}</code></p>
          <p><span>{copy.nearest[language]}</span><code>{formatVector(result.levelOneCodeword)}</code></p>
          <p><span>{copy.index[language]}</span><code data-testid="codec-residual-level-1-index">{result.levelOneIndex}</code></p>
        </article>
        <article>
          <h3>{copy.levelTwo[language]}</h3>
          <p><span>{copy.residual[language]}</span><code data-testid="codec-residual-residual">{formatVector(result.residual)}</code></p>
          <p><span>{copy.nearest[language]}</span><code>{formatVector(result.levelTwoCodeword)}</code></p>
          <p><span>{copy.index[language]}</span><code data-testid="codec-residual-level-2-index">{result.levelTwoIndex}</code></p>
        </article>
        <article>
          <h3>{copy.reconstruction[language]}</h3>
          <p><span>{copy.reconstruction[language]}</span><code data-testid="codec-residual-reconstruction">{formatVector(result.reconstruction)}</code></p>
          <p><span>{copy.error[language]}</span><code data-testid="codec-residual-error">{formatVector(result.error)}</code></p>
        </article>
      </div>

      <div className="codec-residual-footer">
        <div className="codec-residual-index-output">
          <span>{copy.indices[language]}</span>
          <strong data-testid="codec-residual-indices">[{result.levelOneIndex}, {result.levelTwoIndex}]</strong>
        </div>
        <div className="codec-residual-rate" data-testid="codec-residual-rate" data-total-bits={nominalBitsPerVector}>
          <h3>{copy.nominalRate[language]}</h3>
          <div className="codec-residual-rate-values">
            <strong data-level-bits={nominalBitsPerIndex}>{nominalBitsPerIndex} {copy.bitsPerIndex[language]}</strong>
            <strong>{nominalBitsPerVector} {copy.bitsPerVector[language]}</strong>
          </div>
          <code>{copy.rateFormula[language]}</code>
          <p>{copy.rateNote[language]}</p>
        </div>
      </div>
    </section>
  );
}
