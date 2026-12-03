import { claimDemoAudio } from "../audio/demoAudio";
import { Headphones, Play, Square } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { text } from "../content/language";
import type { Language } from "../content/knowledge";
import "./SpatialHeadphoneABComparison.css";

export type SpatialAbTake = "itd" | "ild";
export type LeadingEar = "L" | "R";

export const spatialHeadphoneSignal = {
  durationSeconds: 0.75,
  frequencyHz: 440,
  ildDb: 4,
  itdMs: 0.5,
  sampleRate: 48000,
  gain: 0.28
} as const;

export function createSpatialHeadphoneChannels(take: SpatialAbTake, leadingEar: LeadingEar): [Float32Array, Float32Array] {
  const { durationSeconds, frequencyHz, ildDb, itdMs, sampleRate, gain } = spatialHeadphoneSignal;
  const length = Math.round(durationSeconds * sampleRate);
  const delaySamples = Math.round(itdMs / 1000 * sampleRate);
  const farGain = 10 ** (-ildDb / 20);
  const channels: [Float32Array, Float32Array] = [new Float32Array(length), new Float32Array(length)];
  const sample = (index: number) => {
    if (index < 0 || index >= length) return 0;
    const time = index / sampleRate;
    const fadeIn = Math.min(1, time / 0.01);
    const fadeOut = Math.min(1, (durationSeconds - time) / 0.08);
    return Math.sin(2 * Math.PI * frequencyHz * time) * fadeIn * Math.max(0, fadeOut) * gain;
  };
  const leftIsNear = leadingEar === "L";
  const leftDelay = take === "itd" && leftIsNear ? 0 : take === "itd" ? delaySamples : 0;
  const rightDelay = take === "itd" && leftIsNear ? delaySamples : take === "itd" ? 0 : 0;
  const leftGain = take === "ild" && !leftIsNear ? farGain : 1;
  const rightGain = take === "ild" && leftIsNear ? farGain : 1;
  for (let index = 0; index < length; index += 1) {
    channels[0][index] = sample(index - leftDelay) * leftGain;
    channels[1][index] = sample(index - rightDelay) * rightGain;
  }
  return channels;
}

type Playback = {
  context: AudioContext;
  source: AudioBufferSourceNode;
};

export function SpatialHeadphoneABComparison({ language, relativeAngle }: { language: Language; relativeAngle: number }) {
  const t = (zh: string, en: string, ja: string, ko: string) => text(language, zh, en, ja, ko);
  const [playing, setPlaying] = useState<SpatialAbTake | null>(null);
  const [error, setError] = useState(false);
  const playback = useRef<Playback | null>(null);
  const generation = useRef(0);
  const leadingEar: LeadingEar = relativeAngle > 0 ? "R" : "L";
  const leadingEarLabel = leadingEar === "L"
    ? t("左耳先到", "left ear leads", "左耳が先", "왼쪽 귀가 먼저")
    : t("右耳先到", "right ear leads", "右耳が先", "오른쪽 귀가 먼저");

  function stop(updateState = true) {
    generation.current += 1;
    const current = playback.current;
    playback.current = null;
    if (current) {
      try { current.source.stop(); } catch { /* The source may already have ended. */ }
      current.source.disconnect();
      if (current.context.state !== "closed") void current.context.close().catch(() => {});
    }
    if (updateState) setPlaying(null);
  }

  async function play(take: SpatialAbTake) {
    if (playing === take) {
      stop();
      return;
    }
    stop();
    claimDemoAudio();
    setError(false);
    const AudioContextConstructor = window.AudioContext ?? window.webkitAudioContext;
    if (!AudioContextConstructor) {
      setError(true);
      return;
    }

    const token = generation.current;
    let context: AudioContext | undefined;
    let current: Playback | undefined;
    try {
      context = new AudioContextConstructor();
      const channels = createSpatialHeadphoneChannels(take, leadingEar);
      const buffer = context.createBuffer(2, channels[0].length, spatialHeadphoneSignal.sampleRate);
      buffer.getChannelData(0).set(channels[0]);
      buffer.getChannelData(1).set(channels[1]);
      const source = context.createBufferSource();
      source.buffer = buffer;
      source.connect(context.destination);
      current = { context, source };
      source.onended = () => {
        if (playback.current?.source !== source) return;
        playback.current = null;
        source.disconnect();
        setPlaying(null);
        if (context && context.state !== "closed") void context.close().catch(() => {});
      };
      playback.current = current;
      if (context.state === "suspended") await context.resume();
      if (generation.current !== token || playback.current !== current) {
        if (context.state !== "closed") void context.close().catch(() => {});
        return;
      }
      source.start();
      setPlaying(take);
    } catch {
      if (playback.current === current) stop();
      else if (context && context.state !== "closed") void context.close().catch(() => {});
      setError(true);
    }
  }

  useEffect(() => {
    const halt = () => stop();
    const hide = () => { if (document.hidden) stop(); };
    document.addEventListener("sound-article-play", halt);
    document.addEventListener("visibilitychange", hide);
    return () => {
      document.removeEventListener("sound-article-play", halt);
      document.removeEventListener("visibilitychange", hide);
      stop(false);
    };
  }, []);

  const takeLabel = (take: SpatialAbTake) => take === "itd"
    ? t("A · 仅 ITD", "A · ITD only", "A · ITD のみ", "A · ITD만")
    : t("B · 仅 ILD", "B · ILD only", "B · ILD のみ", "B · ILD만");
  const playLabel = (take: SpatialAbTake) => playing === take
    ? t("停止", "Stop", "停止", "정지")
    : t("播放", "Play", "再生", "재생");

  return <section className="spatial-headphone-ab" data-testid="spatial-headphone-ab" aria-labelledby="spatial-headphone-ab-title">
    <div className="spatial-headphone-ab-heading">
      <div>
        <span className="spatial-headphone-ab-kicker"><Headphones size={16} aria-hidden="true" />{t("耳机受控试听", "Controlled headphone listening", "ヘッドホン制御試聴", "제어된 헤드폰 청취")}</span>
        <h2 id="spatial-headphone-ab-title">{t("耳机 A/B：只隔离一个双耳线索", "Headphone A/B: isolate one binaural cue", "ヘッドホン A/B：両耳の手がかりを1つだけ分離", "헤드폰 A/B: 양이 단서 하나만 분리")}</h2>
      </div>
      <span className="spatial-headphone-ab-direction" data-testid="spatial-ab-leading-ear">{leadingEar} · {leadingEarLabel}</span>
    </div>
    <p className="spatial-headphone-ab-summary">{t("同一个 440 Hz 受控单音包络，A 只改变到达时间，B 只改变左右电平；不加入房间反射、HRTF 或距离衰减。请用耳机比较。", "The same controlled 440 Hz tone burst is used for both takes. A changes arrival time only; B changes left/right level only. No room reflections, HRTF, or distance loss are added. Use headphones.", "同じ 440 Hz の制御トーンを使い、A は到達時間だけ、B は左右レベルだけを変えます。室内反射、HRTF、距離減衰は加えません。ヘッドホンで比較してください。", "같은 440 Hz 제어 톤을 사용합니다. A는 도달 시간만, B는 좌우 레벨만 바꿉니다. 공간 반사, HRTF와 거리 감쇠는 넣지 않습니다. 헤드폰으로 비교하세요.")}</p>
    <dl className="spatial-headphone-ab-specs">
      <div><dt>{t("受控信号", "Controlled signal", "制御信号", "제어 신호")}</dt><dd>440 Hz · 750 ms · 48 kHz</dd></div>
      <div><dt>{t("A · 仅 ITD", "A · ITD only", "A · ITD のみ", "A · ITD만")}</dt><dd>ITD {spatialHeadphoneSignal.itdMs.toFixed(2)} ms · {t("等电平", "equal level", "同じレベル", "동일 레벨")}</dd></div>
      <div><dt>{t("B · 仅 ILD", "B · ILD only", "B · ILD のみ", "B · ILD만")}</dt><dd>ITD 0 ms · ILD {spatialHeadphoneSignal.ildDb.toFixed(1)} dB</dd></div>
    </dl>
    <div className="spatial-headphone-ab-actions">
      {(["itd", "ild"] as const).map(take => <button key={take} type="button" className={playing === take ? "active" : ""} aria-pressed={playing === take} onClick={() => void play(take)}>
        {playing === take ? <Square size={18} aria-hidden="true" /> : <Play size={18} aria-hidden="true" />}
        <span>{takeLabel(take)}</span><small>{playLabel(take)}</small>
      </button>)}
    </div>
    <p className="spatial-headphone-ab-status" role="status" aria-live="polite">{playing ? t(`正在播放 ${takeLabel(playing)}`, `Playing ${takeLabel(playing)}`, `${takeLabel(playing)}を再生中`, `${takeLabel(playing)} 재생 중`) : t("选择 A 或 B 开始试听", "Choose A or B to listen", "A または B を選んで試聴", "A 또는 B를 선택해 청취")}</p>
    {error && <p className="spatial-headphone-ab-error" role="alert">{t("无法播放，请检查浏览器音频权限后重试。", "Playback failed. Check browser audio permissions and retry.", "再生できません。音声権限を確認して再試行してください。", "재생할 수 없습니다. 오디오 권한을 확인하고 다시 시도하세요.")}</p>}
  </section>;
}
