/// <reference types="vite/client" />
import { useEffect, useState } from "react";
import { claimDemoAudio } from "../audio/demoAudio";
import { traditional } from "../content/traditional";
import type { Language } from "../content/knowledge";
import { useLabState } from "../hooks/useLabState";
import "./EventRecordingCase.css";

type Localized = Record<Language, string>;

export type EventRecordingFrame = {
  startSeconds: number;
  endSeconds: number;
  score: number;
};

export type EventRecordingInterval = {
  startSeconds: number;
  endSeconds: number;
  maxScore: number;
  frameCount: number;
};

export type EventRecordingAnalysis = {
  schemaVersion: number;
  recording: {
    file: string;
    sampleRate: number;
    channels: number;
    durationSeconds: number;
    sha256: string;
  };
  classifier: {
    name: string;
    label: string;
    labelIndex: number;
    inputSampleRate: number;
    windowSeconds: number;
    hopSeconds: number;
    modelUrl: string;
    modelSha256: string;
  };
  frames: EventRecordingFrame[];
  annotations: Array<{
    id: string;
    label: string;
    startSeconds: number;
    endSeconds: number;
    kind: "manual" | "reference";
  }>;
  waveformEnvelope: Array<{ min: number; max: number }>;
};

const assetRoot = `${import.meta.env.BASE_URL}ai-event/`;

function l(zh: string, en: string, ja: string, ko: string): Localized {
  return { zh, "zh-Hant": traditional(zh), en, ja, ko };
}

const copy = {
  title: l(
    "真实录音：YAMNet 的狗叫事件分数",
    "Real recording: YAMNet dog-bark event scores",
    "実録音：YAMNet の犬の鳴き声イベントスコア",
    "실제 녹음: YAMNet 개 짖는 소리 이벤트 점수"
  ),
  intro: l(
    "播放器和图表使用同一份 ESC-50 WAV。分数是离线运行 YAMNet 得到的 Bark 类逐窗口输出；窗口起止时间与录音共用秒坐标。",
    "The player and chart use the same ESC-50 WAV. Scores are offline YAMNet outputs for the Bark class; every model window uses the recording's seconds coordinate.",
    "プレーヤーとグラフは同じ ESC-50 WAV を使います。スコアは YAMNet の Bark クラスをオフライン推論した各窓の出力で、モデル窓も録音と同じ秒の座標です。",
    "플레이어와 차트는 같은 ESC-50 WAV를 사용합니다. 점수는 Bark 클래스에 대한 YAMNet 오프라인 추론의 창별 출력이며 모델 창도 녹음과 같은 초 좌표를 사용합니다."
  ),
  audioLabel: l("播放真实狗叫录音", "Play the real dog-bark recording", "実際の犬の鳴き声録音を再生", "실제 개 짖는 소리 녹음 재생"),
  loading: l("正在加载离线分析结果…", "Loading offline analysis…", "オフライン解析結果を読み込み中…", "오프라인 분석 결과 로드 중…"),
  error: l("分析结果加载失败，请刷新重试。", "The analysis result could not be loaded. Refresh and try again.", "解析結果を読み込めません。更新して再試行してください。", "분석 결과를 불러오지 못했습니다. 새로 고쳐 다시 시도하세요."),
  classifier: l("离线分类器", "Offline classifier", "オフライン分類器", "오프라인 분류기"),
  threshold: l("分数阈值", "Score threshold", "スコア閾値", "점수 임계값"),
  minimumFrames: l("最少连续窗口", "Minimum consecutive windows", "最小連続ウィンドウ", "최소 연속 창"),
  frameUnit: l("帧", "frame", "フレーム", "프레임"),
  chartTitle: l("PCM 包络与 Bark 分数（共用时间轴）", "PCM envelope and Bark scores (shared time axis)", "PCM 包絡と Bark スコア（共通の時間軸）", "PCM 포락선과 Bark 점수(공유 시간축)"),
  chartAria: l("真实录音的 PCM 包络、分类分数与时间标注", "PCM envelope, classifier scores and time annotations for the real recording", "実録音の PCM 包絡、分類スコア、時間アノテーション", "실제 녹음의 PCM 포락선·분류 점수·시간 주석"),
  pcmEnvelope: l("上：PCM 振幅包络", "Top: PCM amplitude envelope", "上：PCM 振幅包絡", "위: PCM 진폭 포락선"),
  scorePanel: l("下：YAMNet Bark 分数（0–1）", "Bottom: YAMNet Bark score (0–1)", "下：YAMNet Bark スコア（0–1）", "아래: YAMNet Bark 점수(0–1)"),
  modelWindow: l("每个阶梯段是一扇 {window} s 窗口，步进 {hop} s；不是逐样本概率。", "Each step is a {window} s window with a {hop} s hop; it is not a per-sample probability.", "各ステップは {window} s 窓、{hop} s 間隔で、サンプル単位の確率ではありません。", "각 계단은 {window} s 창과 {hop} s 간격이며 샘플별 확률이 아닙니다."),
  detected: l("检测区间", "Detected interval", "検出区間", "검출 구간"),
  noDetected: l("没有窗口超过阈值", "No window exceeded the threshold", "閾値を超えたウィンドウはありません", "임계값을 넘은 창이 없습니다"),
  annotation: l("人工时间标注", "Manual time annotation", "手動時間アノテーション", "수동 시간 주석"),
  annotationLabel: l("狗叫声", "Dog bark", "犬の鳴き声", "개 짖는 소리"),
  annotationNote: l("此标注是本教学案例的人工时间标注，不是 ESC-50 提供的逐帧真值。", "This is a manual teaching annotation, not ESC-50 frame-level ground truth.", "これは教材用の手動アノテーションで、ESC-50 のフレーム単位正解ではありません。", "이는 교육용 수동 주석이며 ESC-50의 프레임 단위 정답이 아닙니다."),
  peak: l("最高 Bark 分数", "Peak Bark score", "最高 Bark スコア", "최고 Bark 점수"),
  source: l("录音来源与许可", "Recording source and licence", "録音の出典とライセンス", "녹음 출처 및 라이선스"),
  method: l("复现与边界", "Reproduction and limits", "再現と限界", "재현 및 한계"),
  sourceText: l("录音来自 ESC-50 的 ESC-10 狗叫条目；页面保留来源、提交、哈希和 CC BY 信息。", "The recording is the ESC-50 ESC-10 dog clip; the page keeps its source, commit, hash and CC BY information.", "録音は ESC-50 ESC-10 の犬クリップです。出典、コミット、ハッシュ、CC BY 情報をページに残しています。", "녹음은 ESC-50 ESC-10 개 클립입니다. 출처·커밋·해시·CC BY 정보를 페이지에 남깁니다."),
  methodText: l("JSON 是用固定 YAMNet TFLite 模型从这份 WAV 离线生成的逐窗口输出；浏览器只读取结果，不下载模型，也不把分数伪装成 ATST-F 或设备实测。", "The JSON contains window outputs generated offline from this WAV with a pinned YAMNet TFLite model. The browser reads the result only; it does not download the model or present it as ATST-F or a device measurement.", "JSON は固定した YAMNet TFLite モデルでこの WAV からオフライン生成した窓ごとの出力です。ブラウザーは結果だけを読み、モデルをダウンロードせず、ATST-F や実機測定とは表示しません。", "JSON은 고정된 YAMNet TFLite 모델로 이 WAV에서 오프라인 생성한 창별 출력입니다. 브라우저는 결과만 읽으며 모델을 다운로드하지 않고 ATST-F나 장치 측정값으로 표시하지 않습니다."),
  jsonSource: l("分析 JSON", "Analysis JSON", "解析 JSON", "분석 JSON"),
  audioSource: l("WAV 录音", "WAV recording", "WAV 録音", "WAV 녹음"),
  modelSource: l("YAMNet 模型来源", "YAMNet model source", "YAMNet モデルの出典", "YAMNet 모델 출처"),
  seconds: l("秒", "s", "秒", "초")
} satisfies Record<string, Localized>;

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function parseAnalysis(value: unknown): EventRecordingAnalysis {
  if (!value || typeof value !== "object") throw new Error("Invalid event analysis");
  const candidate = value as Partial<EventRecordingAnalysis>;
  if (candidate.schemaVersion !== 1 || !candidate.recording || !candidate.classifier || !Array.isArray(candidate.frames) || !Array.isArray(candidate.annotations) || !Array.isArray(candidate.waveformEnvelope)) {
    throw new Error("Invalid event analysis");
  }
  if (!candidate.frames.length || candidate.frames.some(frame => !frame || !isFiniteNumber(frame.startSeconds) || !isFiniteNumber(frame.endSeconds) || !isFiniteNumber(frame.score) || frame.score < 0 || frame.score > 1)) {
    throw new Error("Invalid event frames");
  }
  if (candidate.annotations.some(annotation => !annotation || !isFiniteNumber(annotation.startSeconds) || !isFiniteNumber(annotation.endSeconds))) {
    throw new Error("Invalid event annotations");
  }
  return candidate as EventRecordingAnalysis;
}

export function detectEventIntervals(frames: readonly EventRecordingFrame[], threshold: number, minimumFrames: number): EventRecordingInterval[] {
  if (!Number.isFinite(threshold) || threshold < 0 || threshold > 1 || !Number.isInteger(minimumFrames) || minimumFrames < 1) {
    throw new RangeError("Expected a threshold in [0, 1] and a positive integer minimumFrames");
  }
  const intervals: EventRecordingInterval[] = [];
  let runStart = -1;
  for (let index = 0; index <= frames.length; index += 1) {
    const positive = index < frames.length && frames[index].score >= threshold;
    if (positive && runStart < 0) runStart = index;
    if (!positive && runStart >= 0) {
      const frameCount = index - runStart;
      if (frameCount >= minimumFrames) {
        const run = frames.slice(runStart, index);
        intervals.push({
          startSeconds: run[0].startSeconds,
          endSeconds: run[run.length - 1].endSeconds,
          maxScore: Math.max(...run.map(frame => frame.score)),
          frameCount
        });
      }
      runStart = -1;
    }
  }
  return intervals;
}

function formatSeconds(value: number): string {
  return (Math.round((value + 1e-9) * 100) / 100).toFixed(2);
}

function analysisPath(data: EventRecordingAnalysis, width: number, height: number): string {
  const center = height / 2;
  const amplitude = height * 0.42;
  const step = width / Math.max(1, data.waveformEnvelope.length - 1);
  return data.waveformEnvelope.map((bin, index) => {
    const x = index * step;
    const top = center - bin.max * amplitude;
    const bottom = center - bin.min * amplitude;
    return `${index === 0 ? "M" : "M"} ${x.toFixed(2)} ${top.toFixed(2)} V ${bottom.toFixed(2)}`;
  }).join(" ");
}

function scorePath(frames: readonly EventRecordingFrame[], duration: number, width: number, baseline: number, scoreHeight: number): string {
  const x = (seconds: number) => Math.max(0, Math.min(width, seconds / duration * width));
  const y = (score: number) => baseline - score * scoreHeight;
  return frames.map(frame => `M ${x(frame.startSeconds).toFixed(2)} ${y(frame.score).toFixed(2)} H ${x(frame.endSeconds).toFixed(2)}`).join(" ");
}

function intervalText(interval: EventRecordingInterval, suffix: string): string {
  return `[${formatSeconds(interval.startSeconds)}, ${formatSeconds(interval.endSeconds)}) ${suffix}`;
}

function RecordingChart({ data, language, threshold, intervals }: { data: EventRecordingAnalysis; language: Language; threshold: number; intervals: readonly EventRecordingInterval[] }) {
  const width = 640;
  const left = 52;
  const right = 14;
  const plotWidth = width - left - right;
  const duration = data.recording.durationSeconds;
  const waveformTop = 42;
  const waveformHeight = 58;
  const scoreBaseline = 236;
  const scoreHeight = 112;
  const x = (seconds: number) => left + Math.max(0, Math.min(duration, seconds)) / duration * plotWidth;
  const scoreY = (score: number) => scoreBaseline - score * scoreHeight;
  const path = analysisPath(data, plotWidth, waveformHeight);
  const score = scorePath(data.frames, duration, plotWidth, scoreBaseline, scoreHeight);
  return <figure className="event-recording-figure">
    <svg className="event-recording-chart" data-testid="event-recording-chart" role="img" aria-label={copy.chartAria[language]} viewBox={`0 0 ${width} 292`}>
      <rect className="event-recording-chart-background" x="0" y="0" width={width} height="292" rx="8" />
      {data.annotations.map(annotation => <rect
        className="event-recording-annotation-band"
        data-testid={`event-recording-annotation-${annotation.id}`}
        key={annotation.id}
        x={x(annotation.startSeconds)}
        y="26"
        width={Math.max(2, x(annotation.endSeconds) - x(annotation.startSeconds))}
        height="222"
      />)}
      {intervals.map((interval, index) => <rect
        className="event-recording-detection-band"
        data-testid="event-recording-detected-band"
        key={`${interval.startSeconds}-${index}`}
        x={x(interval.startSeconds)}
        y="246"
        width={Math.max(2, x(interval.endSeconds) - x(interval.startSeconds))}
        height="12"
      />)}
      <text className="event-recording-panel-title" x={left} y="18">{copy.pcmEnvelope[language]}</text>
      <line className="event-recording-zero-line" x1={left} x2={width - right} y1={waveformTop + waveformHeight / 2} y2={waveformTop + waveformHeight / 2} />
      <path className="event-recording-waveform" data-testid="event-recording-waveform" d={path} transform={`translate(${left} ${waveformTop})`} />
      <line className="event-recording-gridline" x1={left} x2={width - right} y1={scoreBaseline - scoreHeight} y2={scoreBaseline - scoreHeight} />
      <line className="event-recording-gridline" x1={left} x2={width - right} y1={scoreBaseline - scoreHeight / 2} y2={scoreBaseline - scoreHeight / 2} />
      <line className="event-recording-gridline" x1={left} x2={width - right} y1={scoreBaseline} y2={scoreBaseline} />
      <text className="event-recording-panel-title" x={left} y="138">{copy.scorePanel[language]}</text>
      <text className="event-recording-axis-label" textAnchor="end" x={left - 8} y={scoreBaseline - scoreHeight + 5}>1.0</text>
      <text className="event-recording-axis-label" textAnchor="end" x={left - 8} y={scoreBaseline - scoreHeight / 2 + 5}>0.5</text>
      <text className="event-recording-axis-label" textAnchor="end" x={left - 8} y={scoreBaseline + 5}>0.0</text>
      <path className="event-recording-score" data-testid="event-recording-score-path" d={score} transform={`translate(${left} 0)`} />
      <line className="event-recording-threshold" data-testid="event-recording-threshold" x1={left} x2={width - right} y1={scoreY(threshold)} y2={scoreY(threshold)} />
      {data.frames.map((frame, index) => <circle
        className="event-recording-score-point"
        data-testid={index === 0 ? "event-recording-score-point" : undefined}
        key={`${frame.startSeconds}-${index}`}
        cx={x((frame.startSeconds + frame.endSeconds) / 2)}
        cy={scoreY(frame.score)}
        r="3"
      />)}
      {[0, 1, 2, 3, 4, 5].map(seconds => <g key={seconds}>
        <line className="event-recording-tick" x1={x(seconds)} x2={x(seconds)} y1="250" y2="256" />
        <text className="event-recording-axis-label" textAnchor="middle" x={x(seconds)} y="275">{seconds} s</text>
      </g>)}
    </svg>
    <figcaption>{copy.modelWindow[language].replace("{window}", data.classifier.windowSeconds.toFixed(3)).replace("{hop}", data.classifier.hopSeconds.toFixed(4))}</figcaption>
  </figure>;
}

export default function EventRecordingCase({ language }: { language: Language }) {
  const [data, setData] = useState<EventRecordingAnalysis | null>(null);
  const [failed, setFailed] = useState(false);
  const [threshold, setThreshold] = useLabState<number>("event.recordingThreshold", 0.5, (value): value is number => isFiniteNumber(value) && value >= 0.1 && value <= 0.95);
  const [minimumFrames, setMinimumFrames] = useLabState<number>("event.recordingMinimumFrames", 1, (value): value is number => typeof value === "number" && Number.isInteger(value) && value >= 1 && value <= 3);

  useEffect(() => {
    const controller = new AbortController();
    fetch(`${assetRoot}dog-bark-analysis.json`, { signal: controller.signal })
      .then(response => {
        if (!response.ok) throw new Error("Event analysis request failed");
        return response.json();
      })
      .then(value => setData(parseAnalysis(value)))
      .catch(error => {
        if (error?.name !== "AbortError") setFailed(true);
      });
    return () => controller.abort();
  }, []);

  const intervals = data ? detectEventIntervals(data.frames, threshold, minimumFrames) : [];
  const peak = data?.frames.reduce((best, frame) => frame.score > best.score ? frame : best, data.frames[0]) ?? null;
  const unit = copy.seconds[language];
  const audioSource = `${assetRoot}dog-bark-esc50-1-100032-A-0.wav`;

  return <section className="event-recording-case" data-lab-case="" tabIndex={-1} aria-labelledby="event-recording-case-title">
    <header className="event-recording-header">
      <h2 id="event-recording-case-title">{copy.title[language]}</h2>
      <p>{copy.intro[language]}</p>
    </header>
    <div className="event-recording-player">
      <span className="event-recording-player-label">{copy.audioLabel[language]}</span>
      <audio data-testid="event-recording-audio" aria-label={copy.audioLabel[language]} controls preload="metadata" src={audioSource} onPlay={() => claimDemoAudio()} />
    </div>
    <div className="event-recording-meta" aria-live="polite">
      {data && <span>{copy.classifier[language]}: <strong>{data.classifier.name} · {data.classifier.label}</strong> · {data.recording.sampleRate / 1000} kHz / {data.recording.durationSeconds.toFixed(2)} {unit}</span>}
      {!data && !failed && <span>{copy.loading[language]}</span>}
      {failed && <span role="alert">{copy.error[language]}</span>}
    </div>
    {data && <>
      <div className="event-recording-controls">
        <label htmlFor="event-recording-threshold">
          <span>{copy.threshold[language]} <output data-testid="event-recording-threshold-value">{threshold.toFixed(2)}</output></span>
          <input id="event-recording-threshold" aria-label={copy.threshold[language]} type="range" min="0.1" max="0.95" step="0.05" value={threshold} onChange={event => setThreshold(Number(event.target.value))} />
        </label>
        <label htmlFor="event-recording-minimum-frames">
          <span>{copy.minimumFrames[language]}</span>
          <select id="event-recording-minimum-frames" aria-label={copy.minimumFrames[language]} value={minimumFrames} onChange={event => setMinimumFrames(Number(event.target.value))}>
            {[1, 2, 3].map(value => <option key={value} value={value}>{value} {copy.frameUnit[language]}</option>)}
          </select>
        </label>
      </div>
      <RecordingChart data={data} language={language} threshold={threshold} intervals={intervals} />
      <div className="event-recording-readouts">
        <p data-testid="event-recording-peak-score"><strong>{copy.peak[language]}:</strong> {peak?.score.toFixed(4)} · [{formatSeconds(peak?.startSeconds ?? 0)}, {formatSeconds(peak?.endSeconds ?? 0)}) {unit}</p>
        <p data-testid="event-recording-detected"><strong>{copy.detected[language]}:</strong> {intervals.length ? intervals.map(interval => intervalText(interval, unit)).join(" · ") : copy.noDetected[language]}</p>
        <p data-testid="event-recording-annotation"><strong>{copy.annotation[language]}:</strong> {data.annotations.map(annotation => `${copy.annotationLabel[language]} [${formatSeconds(annotation.startSeconds)}, ${formatSeconds(annotation.endSeconds)}) ${unit}`).join(" · ")}. {copy.annotationNote[language]}</p>
      </div>
      <details className="event-recording-details">
        <summary>{copy.source[language]} / {copy.method[language]}</summary>
        <p>{copy.sourceText[language]} <a href={`${assetRoot}SOURCES.md`}>{copy.source[language]}</a></p>
        <p>{copy.methodText[language]} <a href={`${assetRoot}dog-bark-analysis.json`}>{copy.jsonSource[language]}</a> · <a href="https://storage.googleapis.com/mediapipe-models/audio_classifier/yamnet/float32/latest/yamnet.tflite" target="_blank" rel="noreferrer">{copy.modelSource[language]}</a></p>
      </details>
    </>}
  </section>;
}
