import { AudioLines, Binary, FileText, SlidersHorizontal } from "lucide-react";
import type { Language } from "../content/knowledge";
import { text } from "../content/language";

export function TtsPrinciple({ language }: { language: Language }) {
  const t = (zh: string, en: string, ja: string, ko: string) => text(language, zh, en, ja, ko);
  const steps = [
    {
      title: t("文本", "Text", "テキスト", "텍스트"),
      icon: FileText,
      detail: <><code>Hello, AI!</code>{t(" 里的 AI 通常分开念 A、I。逗号提示这里可以停一下，但没写要停多少毫秒。", " is normally read with AI as two letters, A and I. The comma suggests a break, but it doesn't say how many milliseconds to wait.", " の AI は普通、A と I を一文字ずつ読みます。コンマは区切りの手掛かりですが、何ミリ秒待つかまでは指定しません。", "에서 AI는 보통 A와 I를 따로 읽습니다. 쉼표는 잠시 쉬어도 된다는 단서이지, 몇 밀리초 멈출지 정해 주지는 않습니다.")}</>
    },
    {
      title: t("发音与韵律", "Pronunciation and prosody", "発音と韻律", "발음과 운율"),
      icon: AudioLines,
      detail: <>{t("把 Hello 的尾音拉长，和说完后多停一下，是两种不同控制：前者改变发音时长，后者增加词间停顿。", "Lengthening the end of Hello and waiting longer after it are two different controls: the first changes pronunciation duration, while the second adds a between-word pause.", "Hello の語尾を長くすることと、言い終わってから長く待つことは別の制御です。前者は発音時間を、後者は語間ポーズを変えます。", "Hello의 끝소리를 늘이는 것과 말한 뒤 더 기다리는 것은 서로 다른 제어입니다. 전자는 발음 지속 시간을, 후자는 단어 사이 멈춤을 바꿉니다.")} <a href="https://arxiv.org/abs/2006.04558" target="_blank" rel="noreferrer">FastSpeech 2</a>{t(" 明确处理时长、音高和能量，只是一条路线，不是所有 TTS 的共同流程。", " explicitly models duration, pitch, and energy; it is one route, not a universal TTS flow.", " は持続時間・ピッチ・エネルギーを明示的に扱う一経路で、すべての TTS の共通フローではありません。", "는 지속 시간·피치·에너지를 명시적으로 모델링하는 한 경로이며 모든 TTS의 공통 흐름은 아닙니다.")}</>
    },
    {
      title: t("声学表示", "Acoustic representation", "音響表現", "음향 표현"),
      icon: SlidersHorizontal,
      detail: t("一个 PCM 样本是一个时刻的幅度；一帧 Mel 描述一小段声音里各频带有多强。两段试听的停顿相差 0.40 s（0.650 − 0.250）。假设帧移是 10 ms，就相差 40 个帧移，这是时间换算，不是模型实测。", "A PCM sample is one amplitude value. A Mel frame describes the strength of different frequency bands over a short interval. The two pauses differ by 0.40 s (0.650 − 0.250). At an assumed 10 ms hop, that spans 40 hops; this is a conversion, not a model measurement.", "PCM の 1 サンプルは一瞬の振幅、Mel の 1 フレームは短区間の周波数帯ごとの強さです。試聴のポーズの差は 0.40 s（0.650 − 0.250）。フレーム間隔を 10 ms と仮定すると 40 間隔分です。これは時間の換算で、モデルの実測値ではありません。", "PCM 샘플 하나는 한 시점의 진폭이고 Mel 프레임 하나는 짧은 구간의 대역별 세기를 나타냅니다. 두 예시의 쉼은 0.40 s(0.650 − 0.250) 차이입니다. 프레임 간격을 10 ms로 가정하면 40칸입니다. 모델 측정치가 아니라 시간을 환산한 값입니다.")
    },
    {
      title: t("PCM 输出", "PCM output", "PCM 出力", "PCM 출력"),
      icon: Binary,
      detail: <>{t("Mel 帧交给声码器（如 ", "Mel frames go to a vocoder such as ", "Mel フレームは ", "Mel 프레임은 ")}<a href="https://arxiv.org/abs/2010.05646" target="_blank" rel="noreferrer">HiFi-GAN</a>{t("）生成波形；codec token 则用匹配的解码器。试听长版只多插入了 9600 个静音样本（24 kHz）：AI 晚开始了，两个词都没有重新合成。", " to generate a waveform; codec tokens use their matching decoder. The longer edit inserts 9600 silent samples at 24 kHz. AI starts later; neither word was synthesized again.", " などのボコーダーで波形にし、codec token には対応するデコーダーを使います。長い試聴版は無音を 9600 サンプル（24 kHz）足しただけ。AI の出だしは遅くなりますが、単語の音声はどちらも再合成していません。", " 같은 보코더로 파형을 만들고 codec token은 짝이 맞는 디코더를 씁니다. 긴 예시는 24 kHz에서 무음 샘플 9600개만 더했습니다. AI가 늦게 시작하지만 두 단어 모두 다시 합성하지 않았습니다.")}</>
    }
  ];

  return <section className="sound-topic-section tts-principle">
    <div className="sound-topic-section-heading">
      <div>
        <h2>{t("文字怎样变成可播放的声音", "How text becomes playable speech", "文字が再生可能な音声になるまで", "텍스트가 재생 가능한 음성이 되기까지")}</h2>
        <p>{t("先看用 Mel 帧合成语音的一条路线，再看用音频 token 时，最后一步有何不同。", "Follow a synthesis path that uses Mel frames, then see how the final step differs when a model uses audio tokens.", "まず Mel フレームを使う合成の流れをたどり、音声 token を使う場合に最後の段階がどう変わるかを見ます。", "먼저 Mel 프레임을 쓰는 합성 과정을 따라가고, 오디오 토큰을 쓸 때 마지막 단계가 어떻게 달라지는지 살펴봅니다.")}</p>
      </div>
    </div>
    <ol className="ai-topic-flow tts-journey-strip" aria-label={t("TTS 处理流程", "TTS processing flow", "TTS 処理フロー", "TTS 처리 흐름")}>
      {steps.map(({ title, icon: Icon, detail }, index) => <li key={title}>
        <span>{String(index + 1).padStart(2, "0")}</span>
        <Icon className="tts-journey-icon" size={24} aria-hidden="true" />
        <h3>{title}</h3>
        <p>{detail}</p>
      </li>)}
    </ol>
  </section>;
}
