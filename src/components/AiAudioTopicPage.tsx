import { traditional } from "../content/traditional";
import type { ReactNode } from "react";
import { TopicReadingLayout } from "./TopicReadingLayout";
import { ArrowLeft, BookOpen, CircuitBoard } from "lucide-react";
import type { AiAudioLabId, Category, Language, Topic } from "../content/knowledge";
import { TopicPager } from "./TopicPager";
import { AiAudioOverview } from "./AiAudioOverview";
import { AiEnhancementPrinciple } from "./AiEnhancementPrinciple";
import { AsrSignalJourney } from "./AsrVisuals";
import { AsrPrinciple } from "./AsrPrinciple";
import { TtsPrinciple } from "./TtsPrinciple";
import { AudioGenerationPrinciple } from "./AudioGenerationPrinciple";
import { AudioEventPrinciple } from "./AudioEventPrinciple";
import { AiModelReference } from "./AiModelReference";
import { aiArticles } from "../content/aiArticles";

type DisplayTopic = Topic & { category: Category };
type Locale = "zh" | "en" | "ja" | "ko" | "zh-Hant";
type LocalizedText = Record<Locale, string>;
const l = (zh: string, en: string, ja: string, ko: string): LocalizedText => ({ zh, "zh-Hant": traditional(zh), en, ja, ko });

type AiAudioTopicPageProps = {
  relatedTopics?: ReactNode;
  language: Language;
  topic: DisplayTopic;
  mode: AiAudioLabId;
  onBack: () => void;
  onOpenLab: () => void;
  onOpenTopic?: (id: Exclude<AiAudioLabId, "overview">) => void;
  onOpenPrevious?: () => void;
  onOpenNext?: () => void;
};

const flows: Record<Exclude<AiAudioLabId, "overview">, Array<{ title: LocalizedText; detail: LocalizedText }>> = {
  asr: [
    { title: l("先得到 PCM", "Start with PCM", "まず PCM を得る", "먼저 PCM 수집"), detail: l("以说“你好”为例：16 kHz 每秒采集 16000 个幅度值，采样值本身不是汉字。", "For “你好”: 16 kHz captures 16,000 amplitude values per second, not characters.", "「你好」を例に、16 kHz では毎秒 16000 個の振幅値を収録します。値自体は文字ではありません。", "‘你好’를 예로 들면 16 kHz는 초당 16000개의 진폭 값을 수집하며 값 자체는 문자가 아닙니다.") },
    { title: l("提取短时声学模式", "Extract acoustic patterns", "短時間の音響パターン", "단시간 음향 패턴 추출"), detail: l("例如 25 ms 窗取 400 点，每 10 ms 移动 160 点，提取 log-Mel；波形学习前端是另一条路线，不必先做 MFCC。", "A 25 ms window takes 400 samples and a 10 ms hop advances 160 to form log-Mel features. Learned waveform front ends are an alternative; MFCC is not mandatory.", "25 ms 窓は 400 サンプル、10 ms ホップは 160 サンプルで log-Mel を作ります。波形学習は別経路で、MFCC は必須ではありません。", "25 ms 창은 400샘플, 10 ms 홉은 160샘플로 log-Mel을 만듭니다. 파형 학습 프런트엔드는 대안이며 MFCC는 필수가 아닙니다.") },
    { title: l("上下文与 token 决策", "Context and token decisions", "文脈と token の判断", "문맥과 token 판단"), detail: l("Encoder 从连续声学模式建立上下文，再用选定的识别机制估计 token 序列。一个 token 不一定对应一个汉字或一个输入帧。", "The encoder builds context from acoustic patterns; the chosen recognition mechanism estimates tokens. One token need not equal a character or an input frame.", "Encoder が音響パターンから文脈を作り、選択した認識機構で token 列を推定します。token と文字や入力フレームは一対一ではありません。", "Encoder가 음향 패턴에서 문맥을 만들고 선택한 인식 방식으로 token을 추정합니다. token 하나가 문자나 입력 프레임 하나와 일치하지 않을 수 있습니다.") },
    { title: l("解码为可用文本", "Decode usable text", "使える文字列へデコード", "사용할 텍스트로 디코딩"), detail: l("候选 token 经解码得到“你好”。热词可参与候选选择；标点、时间戳按模型或额外模块提供，说话人分离是独立任务。", "Decode candidate tokens into “你好”. Hotwords may guide selection; punctuation and timestamps depend on the model or extra modules. Speaker diarization is a separate task.", "候補 token を「你好」へデコードします。ホットワードは選択に参加でき、句読点と時刻はモデルか追加機構が提供します。話者分離は別タスクです。", "후보 token을 ‘你好’로 디코딩합니다. 핫워드는 선택을 도울 수 있고 구두점·시간 정보는 모델이나 추가 모듈이 제공합니다. 화자 분리는 별도 작업입니다.") }
  ],
  tts: [
    { title: l("文本规范化", "Normalize text", "テキスト正規化", "텍스트 정규화"), detail: l("数字、单位和缩写先转换为可朗读形式。", "Convert numbers, units, and abbreviations into speakable text.", "数字、単位、略語を先に読み上げ可能な形へ変換します。", "숫자·단위·약어를 먼저 읽을 수 있는 형태로 변환합니다.") },
    { title: l("读音与韵律", "Pronunciation and prosody", "発音と韻律", "발음과 운율"), detail: l("预测音素、停顿、重音、语速和音高。", "Predict phonemes, pauses, stress, speaking rate, and pitch.", "音素、ポーズ、強勢、話速、ピッチを予測します。", "음소·멈춤·강세·말하기 속도·피치를 예측합니다.") },
    { title: l("声学表示", "Acoustic representation", "音響表現", "음향 표현"), detail: l("生成 Mel 频谱或神经 codec 表示。", "Generate a Mel spectrogram or neural-codec representation.", "Mel スペクトログラムまたはニューラル codec 表現を生成します。", "Mel 스펙트로그램 또는 신경 codec 표현을 생성합니다.") },
    { title: l("波形重建", "Waveform reconstruction", "波形再構成", "파형 재구성"), detail: l("Mel 走声码器；codec token 走匹配的 codec 解码器，输出 PCM。", "Mel uses a vocoder; codec tokens use a matching codec decoder to produce PCM.", "Mel はボコーダ、codec token は対応する codec デコーダを通して PCM を出力します。", "Mel은 보코더를, codec token은 일치하는 codec 디코더를 거쳐 PCM을 출력합니다.") }
  ],
  generation: [
    { title: l("声音条件", "Audio condition", "音声条件", "오디오 조건"), detail: l("输入文本、参考音色、音乐提示或环境条件。", "Provide text, reference voice, music prompts, or scene conditions.", "テキスト、参照音色、音楽プロンプト、環境条件を入力します。", "텍스트·참조 음색·음악 프롬프트 또는 장면 조건을 입력합니다.") },
    { title: l("压缩表示", "Compressed representation", "圧縮表現", "압축 표현"), detail: l("模型在 Mel、latent 或 codec token 空间中建模。", "Model the sound in Mel, latent, or codec-token space.", "モデルは Mel、latent、codec token の空間で音をモデル化します。", "모델은 Mel, latent 또는 codec token 공간에서 소리를 모델링합니다.") },
    { title: l("生成采样", "Generative sampling", "生成サンプリング", "생성 샘플링"), detail: l("扩散模型或自回归模型逐步生成结果。", "Diffusion or autoregressive models generate the result step by step.", "拡散モデルまたは自己回帰モデルが結果を段階的に生成します。", "확산 모델 또는 자기회귀 모델이 결과를 단계적으로 생성합니다.") },
    { title: l("解码与筛选", "Decode and select", "デコードと選別", "디코딩과 선택"), detail: l("声码器还原波形，再按质量和语义筛选。", "Decode the waveform, then select by quality and semantic fit.", "ボコーダで波形を復元し、品質と意味の適合度で選別します。", "보코더로 파형을 복원한 뒤 품질과 의미 적합성으로 선택합니다.") }
  ],
  event: [
    { title: l("环境 PCM", "Environment PCM", "環境音 PCM", "환경 PCM"), detail: l("采集哭声、狗叫、玻璃破碎等环境声音。", "Capture events such as cries, barks, and glass breaks.", "泣き声、犬の鳴き声、ガラス破損などの環境音を収録します。", "울음·개 짖는 소리·유리 파손 같은 환경음을 수집합니다.") },
    { title: l("log-mel 频谱", "log-mel spectrum", "log-mel スペクトル", "log-mel 스펙트럼"), detail: l("横轴是时间，纵轴是频率，亮度表示能量。", "Time is horizontal, frequency is vertical, and brightness is energy.", "横軸は時間、縦軸は周波数、明るさはエネルギーを示します。", "가로축은 시간, 세로축은 주파수, 밝기는 에너지를 나타냅니다.") },
    { title: l("分类模型", "Classifier", "分類モデル", "분류 모델"), detail: l("CNN、Transformer 或 embedding 模型估计类别。", "CNN, Transformer, or embedding models estimate event classes.", "CNN、Transformer、embedding モデルがイベントのクラスを推定します。", "CNN, Transformer 또는 embedding 모델이 이벤트 클래스를 추정합니다.") },
    { title: l("阈值与告警", "Threshold and alert", "閾値とアラート", "임계값과 알림"), detail: l("结合置信度、持续时间和误报策略触发事件。", "Use confidence, duration, and false-alarm policy to trigger events.", "信頼度、継続時間、誤警報ポリシーを組み合わせてイベントを発火します。", "신뢰도·지속 시간·오탐 정책을 결합해 이벤트를 발생시킵니다.") }
  ],
  enhancement: [
    { title: l("带噪输入", "Noisy input", "ノイズ付き入力", "잡음 입력"), detail: l("输入含噪声、混响或多人叠加的 PCM。", "Input PCM contains noise, reverberation, or multiple speakers.", "入力 PCM にはノイズ、残響、複数話者の重なりが含まれます。", "입력 PCM에는 잡음·잔향·여러 화자의 중첩이 포함됩니다.") },
    { title: l("特征与上下文", "Features and context", "特徴とコンテキスト", "특징과 문맥"), detail: l("模型从波形或复数频谱估计目标声源。", "The model estimates the target source from waveform or complex spectra.", "モデルは波形または複素スペクトルから目標音源を推定します。", "모델은 파형 또는 복소 스펙트럼에서 목표 음원을 추정합니다.") },
    { title: l("掩码或波形重建", "Mask or waveform reconstruction", "マスクまたは波形再構成", "마스크 또는 파형 재구성"), detail: l("生成频谱掩码、滤波器或增强波形。", "Generate a spectral mask, filter, or enhanced waveform.", "スペクトルマスク、フィルタ、強調波形を生成します。", "스펙트럼 마스크·필터 또는 향상된 파형을 생성합니다.") },
    { title: l("质量与延迟", "Quality and latency", "品質と遅延", "품질과 지연"), detail: l("检查残留噪声、失真、可懂度和实时性。", "Check residual noise, distortion, intelligibility, and real-time behavior.", "残留ノイズ、ひずみ、明瞭度、リアルタイム性を確認します。", "잔여 잡음·왜곡·명료도·실시간 동작을 확인합니다.") }
  ],
  codec: [
    { title: l("从样本提取特征", "From samples to features", "サンプルから特徴へ", "샘플에서 특징으로"), detail: l("编码器读入 PCM 波形，在较稀疏的时间位置输出连续向量。向量描述这一带声音的特征，还不是能直接发送的码本编号。", "The encoder reads PCM and produces a sequence of continuous vectors at a lower time resolution. Each describes a stretch of sound; it is not yet a codebook index.", "符号器は PCM 波形を読み、より粗い時間刻みで連続ベクトルを出します。各ベクトルはその付近の音の特徴で、まだコードブックの番号ではありません。", "인코더는 PCM 파형을 읽고 더 긴 시간 간격으로 연속 벡터를 출력합니다. 각 벡터는 그 주변 소리의 특징이지 아직 코드북 번호는 아닙니다.") },
    { title: l("第一张表选近似值", "Look up a first approximation", "最初の近似を選ぶ", "첫 번째 근삿값 찾기"), detail: l("量化器在第一张表里选离输入向量最近的一项，记下行号。表里有 4 项时，用 2 bit 就能指出其中任意一项，不必发送整行坐标。", "The quantizer finds the closest entry in the first table and records its row number. With four entries, two bits identify any row without sending its coordinates.", "量子化器は最初の表で入力に最も近い項目を選び、行番号を記録します。4 項目なら 2 bit でどの行かを指定でき、座標を送る必要はありません。", "양자화기는 첫 표에서 입력과 가장 가까운 항목을 골라 행 번호를 기록합니다. 네 항목이면 좌표 대신 2 bit로 어느 행인지 알릴 수 있습니다.") },
    { title: l("第二张表补差值", "Encode what is left over", "残った差を符号化する", "남은 차이 부호화하기"), detail: l("用输入向量减去第一项，得到残差。第二张表去逼近的是这份差值，不是重新编码原始声音。若两张表各有 4 项，两个定长编号共占 4 bit。", "Subtract the first entry from the input. The second table approximates that remainder, not the original sound all over again. Two four-entry tables cost four fixed-width index bits in total per vector.", "入力から最初の項目を引いた残りが残差です。二つ目の表が近似するのは元の音ではなく、この差です。どちらも 4 項目なら固定長の番号は二つで計 4 bit です。", "입력에서 첫 항목을 빼면 잔차가 남습니다. 둘째 표는 원음을 다시 부호화하는 게 아니라 이 차이를 근사합니다. 두 표가 각각 네 항목이면 고정 길이 번호 둘은 모두 4 bit입니다.") },
    { title: l("解码端查表相加", "Add the entries, then decode", "表の値を足して復号する", "표에서 찾아 더한 뒤 복호하기"), detail: l("接收端用两个编号分别查表，把两个向量相加。真实系统再把整串近似向量交给匹配的神经解码器生成 PCM。若两个输入给出相同的编号，单靠编号就分不出原来是哪一个。", "The receiver looks up each index in its own table and adds the two vectors. In a real codec, a matching neural decoder turns the sequence of approximations into PCM. If two inputs produce the same indices, the indices alone cannot tell them apart.", "受信側は各番号を対応する表で引き、二つのベクトルを足します。実機では近似ベクトル列を対応するニューラル復号器に渡して PCM を得ます。二つの入力が同じ番号列なら、番号だけでは元の入力を区別できません。", "수신기는 각 번호를 해당 표에서 찾아 두 벡터를 더합니다. 실제 코덱은 근사 벡터열을 짝이 맞는 신경 디코더에 넣어 PCM을 만듭니다. 서로 다른 입력이 같은 번호를 냈다면 번호만으로 둘을 구별할 수 없습니다.") }
  ]
};

const modeLabels: Record<AiAudioLabId, LocalizedText> = {
  overview: l("AI 音频总流程", "AI audio overview", "AI オーディオ全体の流れ", "AI 오디오 전체 흐름"),
  asr: l("语音识别", "ASR", "音声認識", "음성 인식"),
  tts: l("语音合成", "TTS", "音声合成", "음성 합성"),
  generation: l("音频生成", "Generation", "オーディオ生成", "오디오 생성"),
  event: l("事件识别", "Event detection", "イベント認識", "이벤트 인식"),
  enhancement: l("音频增强", "Enhancement", "オーディオ強調", "오디오 향상"),
  codec: l("神经编码", "Neural coding", "ニューラル符号化", "신경 코딩")
};

const introHeadings: Partial<Record<AiAudioLabId, LocalizedText>> = {
  tts: l("读音错了，还是停顿不对？", "Wrong pronunciation or a misplaced pause?", "読み間違いか、間の取り方か？", "발음이 틀렸을까요, 쉼이 어색할까요?"),
  event: l("一条标签够不够给视频配字幕？", "Is a clip label enough to caption a video?", "ラベル一つで映像に字幕を付けられる？", "클립 라벨만으로 영상에 자막을 달 수 있을까요?"),
  codec: l("两端为什么要用同一套码本？", "Why must both ends share the codebooks?", "なぜ送信側と受信側で同じ表を使う？", "왜 송수신기가 같은 코드북을 써야 할까요?")
};

type AiArticle = (typeof aiArticles)[AiAudioLabId];

function AiAdvancedReading({ article, mode, language }: { article: AiArticle; mode: AiAudioLabId; language: Language }) {
  const fields: Array<[string, string]> = [
    [l("输入", "Input", "入力", "입력")[language], article.technical.input[language]],
    [l("模型表示", "Representation", "モデル表現", "모델 표현")[language], article.technical.representation[language]],
    [l("输出", "Output", "出力", "출력")[language], article.technical.output[language]],
    [l("训练目标", "Training objective", "学習目標", "학습 목표")[language], article.technical.objective[language]],
    [l("评价指标", "Evaluation metrics", "評価指標", "평가 지표")[language], article.technical.metrics[language]],
    [l("部署约束", "Deployment constraints", "デプロイ上の制約", "배포 제약")[language], article.technical.deployment[language]]
  ];
  const sections = article.sections.filter(section => section.title.en !== "Principles");

  return (
    <section className="sound-topic-section ai-topic-advanced-reading" aria-labelledby="ai-advanced-reading-title">
      <div className="sound-topic-section-heading">
        <div>
          <h2 id="ai-advanced-reading-title">{l("进阶阅读", "Advanced reading", "発展読解", "심화 읽기")[language]}</h2>
          <p>{l("从演示走向部署，还需核对训练目标、评估指标和运行约束。", "Moving from a walkthrough to deployment requires checking the training objective, evaluation metrics, and runtime constraints.", "デモからデプロイへ進むには、学習目標、評価指標、実行時の制約を確認する必要があります。", "데모에서 배포로 나아가려면 학습 목표·평가 지표·실행 제약을 확인해야 합니다.")[language]}</p>
        </div>
      </div>
      <details className="ai-topic-advanced-details">
        <summary>{l("进阶阅读", "Advanced reading", "発展読解", "심화 읽기")[language]}</summary>
        <section className="ai-technical-section" aria-labelledby="ai-technical-title">
          <div className="ai-article-section-heading ai-model-heading">
            <span>{l("从模型到产品", "From model to product", "モデルから製品へ", "모델에서 제품으로")[language]}</span>
            <h3 id="ai-technical-title">{l("工程技术剖面", "Engineering Technical Profile", "エンジニアリング技術プロファイル", "엔지니어링 기술 프로필")[language]}</h3>
          </div>
          <dl className="ai-technical-grid">
            {fields.map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
          {mode !== "codec" && article.equations.length > 0 && <div className="ai-equation-grid" aria-label={l("核心公式", "Core equations", "主要な式", "핵심 공식")[language]}>
            {article.equations.map(equation => (
              <article key={equation.expression}>
                <h3>{equation.title[language]}</h3>
                <code>{equation.expression}</code>
                <p>{equation.explanation[language]}</p>
              </article>
            ))}
          </div>}
        </section>
        <section className="ai-model-section" aria-labelledby="ai-model-section-title">
          <div className="ai-article-section-heading ai-model-heading">
            <span>{l("模型参考", "Model references", "モデルの参考", "모델 참고")[language]}</span>
            <h3 id="ai-model-section-title">{l("经典与补充方案", "Classic and complementary approaches", "従来方式と補足モデル", "고전 방식과 보완 모델")[language]}</h3>
          </div>
          <p>{l("以下按机制与应用作对照，不构成模型排名；主线模型与核查日期见上方参考模型区域。", "These compare mechanisms and applications rather than ranking models; the primary model and review date are in the reference section above.", "以下は仕組み・用途の比較で、モデルの順位付けではありません。主モデルと確認日は上の参考モデル欄にあります。", "아래 내용은 원리·용도 비교이며 모델 순위가 아닙니다. 주 모델과 확인 날짜는 위의 참고 모델 영역에 있습니다.")[language]}</p>
          <div className="ai-model-grid">
            {article.models.map(model => (
              <details className="ai-model-card" key={model.name}>
                <summary><h3>{model.name}</h3><span>{model.task[language]}</span></summary>
                <dl>
                  <div>
                    <dt>{l("基本原理", "Principle", "基本原理", "기본 원리")[language]}</dt>
                    <dd>{model.principle[language]}</dd>
                  </div>
                  <div>
                    <dt>{l("部署与用途", "Deployment and use", "デプロイと用途", "배포와 용도")[language]}</dt>
                    <dd>{model.deployment[language]}</dd>
                  </div>
                  <div>
                    <dt>{l("注意点", "Caution", "注意点", "주의점")[language]}</dt>
                    <dd>{model.caution[language]}</dd>
                  </div>
                </dl>
              </details>
            ))}
          </div>
        </section>
        <section className="ai-article-body" aria-label={l("AI 音频文章内容", "AI audio article content", "AI音響記事の内容", "AI 오디오 문서 내용")[language]}>
          {sections.map(section => (
            <details className="ai-article-card" key={section.title.en}>
              <summary>{section.title[language]}</summary>
              <p>{section.body[language]}</p>
              {section.points && <ul>{section.points.map(point => <li key={point.en}>{point[language]}</li>)}</ul>}
            </details>
          ))}
        </section>
      </details>
    </section>
  );
}

export function AiAudioTopicPage({ relatedTopics, language, topic, mode, onBack, onOpenLab, onOpenTopic, onOpenPrevious, onOpenNext }: AiAudioTopicPageProps) {
  const detail = topic.detail;
  const article = aiArticles[mode];
  const steps = mode === "overview" ? [] : flows[mode];
  const t = (zh: string, en: string, ja: string, ko: string) => ({ zh, "zh-Hant": traditional(zh), en, ja, ko })[language];
  return (
    <main className={`sound-topic-page ai-topic-page${mode === "overview" ? " ai-overview-page" : ""}`} aria-labelledby="ai-topic-title">
      <header className="sound-topic-hero">
        <button className="sound-topic-back" type="button" onClick={onBack}><ArrowLeft size={17} aria-hidden="true" />{t("返回知识库", "Back to knowledge base", "ナレッジベースに戻る", "지식 베이스로 돌아가기")}</button>
        <div className="sound-topic-kicker"><BookOpen size={16} aria-hidden="true" />{t("AI 音频 · 专业内容", "AI audio · Deep dive", "AI オーディオ · 詳細解説", "AI 오디오 · 심층 내용")}</div>
        <h1 id="ai-topic-title">{topic.title[language]}</h1>
        <p className="sound-topic-lede">{topic.summary[language]}</p>
        <div className="sound-topic-meta"><span>{modeLabels[mode][language]}</span><span>{t("模型与部署", "Models and deployment", "モデルとデプロイ", "모델과 배포")}</span><span>{t("实验验证", "Hands-on lab", "実験で検証", "실험 검증")}</span></div>
      </header>
      <TopicReadingLayout language={language}>
        {mode === "overview" ? <AiAudioOverview language={language} onOpen={onOpenTopic} /> : <>
        <section className="sound-topic-section sound-topic-intro"><div><h2>{introHeadings[mode]?.[language] ?? t("先明确任务，再选择模型", "Define the task before choosing the model", "まずタスクを定義してからモデルを選ぶ", "먼저 작업을 정의한 뒤 모델을 선택하세요")}</h2>{mode === "asr" ? <><p>{detail.explanation[language].split("\n\n")[0]}</p><details className="asr-reading-more"><summary>{t("展开输入与输出说明", "Input and output details", "入力と出力の説明", "입력과 출력 설명")}</summary>{detail.explanation[language].split("\n\n").slice(1).map((paragraph,index)=><p key={index}>{paragraph}</p>)}</details></> : detail.explanation[language].split("\n\n").map((paragraph, index) => <p key={index}>{paragraph}</p>)}</div></section>
        {mode === "asr" ? <AsrSignalJourney language={language} /> : mode === "tts" ? <TtsPrinciple language={language} /> : mode === "generation" ? <AudioGenerationPrinciple language={language} /> : mode === "event" ? <AudioEventPrinciple language={language} /> : <>
        <section className="sound-topic-section">
          <div className="sound-topic-section-heading"><div>
            <h2>{mode === "codec" ? t("用两张码表描述一帧声音", "Two codebooks for one frame of sound", "二つの表で音の一フレームを表す", "두 코드북으로 소리 한 프레임 표현하기") : t("这张卡片的 AI 音频链路", "The AI audio path for this topic", "このテーマの AI オーディオ経路", "이 주제의 AI 오디오 경로")}</h2>
            <p>{mode === "codec" ? t("这里跟踪一个时间位置上的向量。两级 RVQ 用两张表，第一张给近似值，第二张补误差；这不是所有神经编解码器的固定配置。", "Follow one vector at one point in time. In this two-stage RVQ example, the first table gives an approximation and the second refines it. Other codecs need not use two tables.", "一つの時刻のベクトルを追います。この二段 RVQ の例では最初の表で近似し、次の表で誤差を補います。表の数はコーデックによって異なります。", "한 시점의 벡터를 따라가 봅니다. 이 2단계 RVQ 예시에서는 첫 표가 근삿값을 정하고 둘째 표가 오차를 보완합니다. 모든 코덱이 표를 두 개 쓰는 것은 아닙니다.") : t("输入表示、模型输出和工程后处理会随任务变化，不能把所有 AI 音频都当成频谱图像分类。", "Input representations, model outputs, and engineering post-processing vary by task; not all AI audio is spectrogram classification.", "入力表現、モデル出力、実装上の後処理はタスクごとに異なり、すべての AI オーディオをスペクトログラム分類とみなすことはできません。", "입력 표현·모델 출력·엔지니어링 후처리는 작업마다 다르며 모든 AI 오디오를 스펙트로그램 분류로 볼 수 없습니다.")}</p>
          </div></div>
          <ol className="ai-topic-flow" aria-label={t("AI 音频处理流程", "AI audio processing flow", "AI オーディオ処理フロー", "AI 오디오 처리 흐름")}>
            {steps.map((step, index) => <li key={step.title.en}><span>{String(index + 1).padStart(2, "0")}</span><h3>{step.title[language]}</h3><p>{step.detail[language]}</p></li>)}
          </ol>
        </section>
        </>}
        {mode === "enhancement" && <section className="sound-topic-section"><AiEnhancementPrinciple language={language} /></section>}
        {mode === "asr" && <AsrPrinciple language={language} />}
        </>}
        <div className="sound-topic-section"><AiModelReference mode={mode} language={language} compact={mode !== "overview"} /></div>
        {detail.lab &&
        <section className="sound-topic-section ai-topic-lab-entry" aria-label={t("当前主题实验室入口", "Current topic lab entry", "現在のテーマのラボ入口", "현재 주제 실험실 입구")}><div className="sound-topic-cta"><CircuitBoard size={22} aria-hidden="true" /><h2>{detail.lab?.title[language]}</h2><p>{detail.lab?.description[language]}</p><button className="diagram-open-button" type="button" onClick={onOpenLab}>{detail.lab?.buttonLabel[language]}</button></div></section>
        }
        {mode !== "overview" && <AiAdvancedReading article={article} mode={mode} language={language} />}
        <section className="sound-topic-section"><div className="sound-topic-section-heading"><div><h2>{t("核心知识点", "Core concepts", "核心概念", "핵심 개념")}</h2><p>{t("核心知识点用于界定任务边界；训练目标、评估指标与部署约束共同决定工程取舍。", "Core concepts define the task boundary; training objectives, evaluation metrics, and deployment constraints shape engineering trade-offs.", "核心概念はタスクの境界を定め、学習目標・評価指標・デプロイ制約が実装上の選択を左右します。", "핵심 개념은 작업 경계를 정하고 학습 목표·평가 지표·배포 제약이 엔지니어링 선택을 좌우합니다.")}</p></div></div><ul className="ai-topic-concepts">{detail.keyConcepts.map((concept) => <li key={concept.en}>{concept[language]}</li>)}</ul></section>
        <section className="sound-topic-section"><div><h2>{t("工程边界", "Engineering boundary", "実装上の境界", "엔지니어링 경계")}</h2><p>{detail.misconception[language]}</p></div></section>
        <section className="sound-topic-section"><div className="sound-topic-section-heading"><div><h2>{t("相关术语", "Related terms", "関連用語", "관련 용어")}</h2></div></div><div className="ai-topic-terms">{detail.termExplanations?.map((term) => <details key={term.name.en}><summary>{term.name[language]}</summary><p>{term.explanation[language]}</p></details>)}</div></section>
      </TopicReadingLayout>
      {relatedTopics}
      <TopicPager language={language} onBack={onBack} onPrevious={onOpenPrevious} onNext={onOpenNext} />
    </main>
  );
}
