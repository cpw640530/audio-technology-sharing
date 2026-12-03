import { useEffect, useRef, useState } from "react";
import { claimDemoAudio } from "../audio/demoAudio";
import { text } from "../content/language";
import type { Language } from "../content/knowledge";
import "./TtsPauseCase.css";

type VariantKey = "short" | "long";

type TimelineSegment = {
  label: string;
  start: number;
  end: number;
  kind: "speech" | "pause";
};

type Variant = {
  key: VariantKey;
  pause: number;
  duration: number;
  file: string;
  segments: TimelineSegment[];
};

const audioUrl = (file: string) => `${import.meta.env.BASE_URL}audio/${file}`;

const variants: Variant[] = [
  {
    key: "short",
    pause: 0.25,
    duration: 1.416,
    file: audioUrl("tts-pause-short.wav"),
    segments: [
      { label: "Hello", start: 0, end: 0.425, kind: "speech" },
      { label: "pause", start: 0.425, end: 0.675, kind: "pause" },
      { label: "AI", start: 0.675, end: 1.416, kind: "speech" }
    ]
  },
  {
    key: "long",
    pause: 0.65,
    duration: 1.816,
    file: audioUrl("tts-pause-long.wav"),
    segments: [
      { label: "Hello", start: 0, end: 0.425, kind: "speech" },
      { label: "pause", start: 0.425, end: 1.075, kind: "pause" },
      { label: "AI", start: 1.075, end: 1.816, kind: "speech" }
    ]
  }
];

const zeroPositions: Record<VariantKey, number> = { short: 0, long: 0 };

function seconds(value: number) {
  return `${value.toFixed(3)} s`;
}

export default function TtsPauseCase({ language }: { language: Language }) {
  const t = (zh: string, en: string, ja: string, ko: string) => text(language, zh, en, ja, ko);
  const players = useRef<Record<VariantKey, HTMLAudioElement | null>>({ short: null, long: null });
  const [positions, setPositions] = useState(zeroPositions);
  const [activeVariant, setActiveVariant] = useState<VariantKey | null>(null);

  useEffect(() => () => {
    variants.forEach(variant => players.current[variant.key]?.pause());
  }, []);

  function handlePlay(key: VariantKey) {
    claimDemoAudio();
    variants.forEach(variant => {
      if (variant.key !== key) players.current[variant.key]?.pause();
    });
    setActiveVariant(key);
  }

  function handlePause(key: VariantKey) {
    setActiveVariant(current => current === key ? null : current);
  }

  function handleTimeUpdate(key: VariantKey, currentTime: number) {
    setPositions(current => ({ ...current, [key]: currentTime }));
  }

  function handleEnded(key: VariantKey) {
    setActiveVariant(current => current === key ? null : current);
    setPositions(current => ({ ...current, [key]: variants.find(variant => variant.key === key)?.duration ?? 0 }));
  }

  const labels = {
    short: {
      title: t("A · 短停顿", "A · Short pause", "A · 短いポーズ", "A · 짧은 멈춤"),
      aria: t("播放 A 短停顿音频", "Play A, short-pause audio", "A の短いポーズ音声を再生", "A 짧은 멈춤 오디오 재생")
    },
    long: {
      title: t("B · 长停顿", "B · Long pause", "B · 長いポーズ", "B · 긴 멈춤"),
      aria: t("播放 B 长停顿音频", "Play B, long-pause audio", "B の長いポーズ音声を再生", "B 긴 멈춤 오디오 재생")
    }
  } satisfies Record<VariantKey, { title: string; aria: string }>;

  return (
    <section
      className="tts-pause-case"
      aria-labelledby="tts-pause-case-title"
      data-testid="tts-pause-case"
    >
      <div className="tts-pause-case-heading">
        <div>
          <span className="tts-pause-case-kicker">{t("真实音频对比", "Real audio comparison", "実音声の比較", "실제 오디오 비교")}</span>
          <h2 id="tts-pause-case-title">{t("固定音频案例：只改变停顿", "Fixed audio case: change the pause only", "固定音声ケース：ポーズだけを変える", "고정 오디오 사례: 멈춤만 바꾸기")}</h2>
          <p>
            {t(
              "同一语句 ",
              "The same phrase, ",
              "同じフレーズ「",
              "같은 문장 "
            )}
            <code>Hello, AI!</code>
            {t(
              " 使用同一声线的固定 TTS 音频；A/B 只改变两个词之间的静音长度。光标来自实际播放器的 currentTime。",
              " uses one fixed TTS voice; A/B changes only the silence between the two words. The cursor follows the real player's currentTime.",
              "」を同じ固定 TTS 音声で再生し、A/B では二つの語の間の無音だけを変えます。カーソルは実際のプレーヤーの currentTime に同期します。",
              "를 같은 고정 TTS 음성으로 재생하며 A/B는 두 단어 사이의 무음 길이만 바꿉니다. 커서는 실제 플레이어의 currentTime에 동기화됩니다."
            )}
          </p>
        </div>
        <div className="tts-pause-case-phrase" aria-label={t("试听语句", "Phrase to play", "再生するフレーズ", "재생할 문장")}>
          <span>{t("同一句", "Same phrase", "同じフレーズ", "같은 문장")}</span>
          <strong>Hello, AI!</strong>
        </div>
      </div>

      <p className="tts-pause-case-boundary">
        {t(
          "音频资产随组件发布，不是浏览器实时 TTS，也不展示模型推理轨迹。",
          "The audio assets ship with this component; they are not live browser TTS or a model-inference trace.",
          "音声アセットはこのコンポーネントに同梱され、ブラウザのリアルタイム TTS やモデル推論トレースではありません。",
          "오디오 자산은 이 컴포넌트에 포함되어 있으며 브라우저 실시간 TTS나 모델 추론 트레이스가 아닙니다."
        )}
      </p>

      <div className="tts-pause-variants">
        {variants.map(variant => {
          const position = Math.min(Math.max(positions[variant.key], 0), variant.duration);
          const progress = variant.duration === 0 ? 0 : position / variant.duration * 100;
          return (
            <article className="tts-pause-variant" key={variant.key} data-testid={`tts-pause-variant-${variant.key}`}>
              <div className="tts-pause-variant-heading">
                <h3>{labels[variant.key].title}</h3>
                <span>{t("停顿", "Pause", "ポーズ", "멈춤")} {seconds(variant.pause)}</span>
              </div>
              <audio
                ref={player => { players.current[variant.key] = player; }}
                aria-label={labels[variant.key].aria}
                controls
                preload="metadata"
                src={variant.file}
                onPlay={() => handlePlay(variant.key)}
                onPause={() => handlePause(variant.key)}
                onTimeUpdate={event => handleTimeUpdate(variant.key, event.currentTarget.currentTime)}
                onEnded={() => handleEnded(variant.key)}
              />
              <div className="tts-pause-timing" aria-label={t("真实音频时间线", "Real audio timeline", "実音声のタイムライン", "실제 오디오 타임라인")}>
                <div className="tts-pause-track" data-testid={`tts-pause-track-${variant.key}`}>
                  {variant.segments.map(segment => (
                    <span
                      className={`tts-pause-segment tts-pause-segment-${segment.kind}`}
                      key={`${variant.key}-${segment.label}`}
                      style={{ width: `${(segment.end - segment.start) / variant.duration * 100}%` }}
                    >
                      {segment.label}
                    </span>
                  ))}
                  <span
                    aria-hidden="true"
                    className="tts-pause-cursor"
                    data-testid={`tts-pause-cursor-${variant.key}`}
                    style={{ left: `${progress}%` }}
                  />
                </div>
                <div className="tts-pause-timing-readout">
                  <span data-testid={`tts-pause-current-${variant.key}`}>{seconds(position)}</span>
                  <span>{seconds(variant.duration)}</span>
                </div>
              </div>
              <dl className="tts-pause-variant-stats">
                <div>
                  <dt>{t("总时长", "Total", "合計", "전체")}</dt>
                  <dd>{seconds(variant.duration)}</dd>
                </div>
                <div>
                  <dt>{t("改变的量", "Changed", "変更した量", "바꾼 값")}</dt>
                  <dd>{seconds(variant.pause)} {t("静音", "silence", "無音", "무음")}</dd>
                </div>
              </dl>
              <p className="tts-pause-sync-note">
                {activeVariant === variant.key
                  ? t("正在按实际播放进度移动。", "Following the real playback position.", "実際の再生位置に追従しています。", "실제 재생 위치를 따라갑니다.")
                  : t("按播放器试听；时间线会跟随播放。", "Use the player to listen; the timeline follows playback.", "プレーヤーで再生するとタイムラインが追従します。", "플레이어로 재생하면 타임라인이 따라갑니다.")}
              </p>
            </article>
          );
        })}
      </div>

      <div className="tts-pause-summary">
        <h3>{t("只改了什么", "What changed", "変えたのは何か", "무엇이 바뀌었나")}</h3>
        <table>
          <caption className="sr-only">{t("短停顿和长停顿的音频对比", "Short- and long-pause audio comparison", "短いポーズと長いポーズの音声比較", "짧은 멈춤과 긴 멈춤 오디오 비교")}</caption>
          <thead>
            <tr>
              <th scope="col">{t("指标", "Metric", "指標", "지표")}</th>
              <th scope="col">A</th>
              <th scope="col">B</th>
              <th scope="col">{t("差值", "Difference", "差", "차이")}</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <th scope="row">{t("语句", "Phrase", "フレーズ", "문장")}</th>
              <td colSpan={2}><code>Hello, AI!</code></td>
              <td>{t("相同", "same", "同じ", "같음")}</td>
            </tr>
            <tr>
              <th scope="row">{t("中间静音", "Inserted silence", "挿入した無音", "삽입한 무음")}</th>
              <td>{seconds(variants[0].pause)}</td>
              <td>{seconds(variants[1].pause)}</td>
              <td>+{seconds(variants[1].pause - variants[0].pause)}</td>
            </tr>
            <tr>
              <th scope="row">{t("总时长", "Total duration", "合計時間", "전체 길이")}</th>
              <td>{seconds(variants[0].duration)}</td>
              <td>{seconds(variants[1].duration)}</td>
              <td>+{seconds(variants[1].duration - variants[0].duration)}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  );
}
