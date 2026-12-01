import { lazy, Suspense, useContext, useEffect, useRef, useState } from "react";
import { Activity, ArrowLeft, Play, RotateCcw, Square } from "lucide-react";
import { LabSessionContext, useLabState } from "../hooks/useLabState";
import type { Language } from "../content/knowledge";
import { text } from "../content/language";
import { soundSpectrumFilmLabHref, topicHref } from "../content/topicRoutes";
import { waveSpectrumTopic } from "../content/waveSpectrum";
import { SoundCompositionExperiment } from "./SoundCompositionExperiment";
import { componentFrequencies, initialAmplitudes, mixtureSample, periodicCoefficients, twoToneFrequencies, twoToneInitialAmplitudes } from "./waveSpectrumModel";
import "./WaveSpectrumLab.css";

const colors = ["#7ee7d8", "#f0c470", "#f29a9a"];
const WaveSpectrum3D = lazy(() => import("./WaveSpectrum3D"));

type Playback = { context: AudioContext; oscillator: OscillatorNode; gain: GainNode; started: boolean };
const waveformDurationMs = 20;
const waveformSampleCount = 240;
const waveformAmplitudeScale = 0.3;

function isValidAmplitudes(value: unknown, length: number, max = 0.3): value is number[] {
  return Array.isArray(value) && value.length === length && value.every(item => typeof item === "number" && Number.isFinite(item) && item >= 0 && item <= max && Math.abs(item * 100 - Math.round(item * 100)) < 1e-9);
}

export function WaveSpectrumLab({ language, onBack, onBackToDetails }: {
  language: Language; onBack: () => void; onBackToDetails: () => void;
}) {
  const session = useContext(LabSessionContext);
  const isTwoTonePreset = session?.sharedValues !== undefined;
  const frequencies = isTwoTonePreset ? twoToneFrequencies : componentFrequencies;
  const defaultAmplitudes = isTwoTonePreset ? twoToneInitialAmplitudes : initialAmplitudes;
  const phaseIndex = isTwoTonePreset ? 1 : 2;
  const [freeAmplitudes, setFreeAmplitudes] = useLabState<number[]>(
    "WaveSpectrumLab.amplitudes",
    initialAmplitudes,
    value => isValidAmplitudes(value, componentFrequencies.length)
  );
  const [twoToneAmplitudes, setTwoToneAmplitudes] = useState(twoToneInitialAmplitudes);
  const [freePhase, setFreePhase] = useLabState(
    "WaveSpectrumLab.phase",
    0,
    (value): value is number => typeof value === "number" && Number.isFinite(value) && Number.isInteger(value) && value >= 0 && value <= 360 && value % 15 === 0
  );
  const amplitudes = isTwoTonePreset ? twoToneAmplitudes : freeAmplitudes;
  const setAmplitudes = isTwoTonePreset ? setTwoToneAmplitudes : setFreeAmplitudes;
  const phase = isTwoTonePreset ? 0 : freePhase;
  const setPhase = setFreePhase;
  const [playing, setPlaying] = useState(false);
  const [error, setError] = useState(false);
  const audio = useRef<Playback | null>(null);
  const t = (zh: string, en: string, ja: string, ko: string) => text(language, zh, en, ja, ko);
  const phaseFrequency = frequencies[phaseIndex];
  const rms = Math.sqrt(amplitudes.reduce((power, a) => power + a * a / 2, 0));
  const waveformPath = Array.from({ length: waveformSampleCount + 1 }, (_, index) => {
    const timeMs = index / waveformSampleCount * waveformDurationMs;
    const sample = mixtureSample(timeMs / 1000, amplitudes, phase, frequencies, phaseIndex);
    const x = 44 + index / waveformSampleCount * 356;
    const y = 75 - sample / waveformAmplitudeScale * 55;
    return `${index === 0 ? "M" : "L"}${x},${y}`;
  }).join(" ");

  function stop(updateState = true) {
    const current = audio.current;
    audio.current = null;
    if (current) {
      if (current.started) current.oscillator.stop();
      current.oscillator.disconnect();
      current.gain.disconnect();
      void current.context.close().catch(() => {});
    }
    if (updateState) setPlaying(false);
  }

  function updateWave(current: Playback) {
    const { real, imag } = periodicCoefficients(amplitudes, phase, phaseIndex);
    current.oscillator.setPeriodicWave(current.context.createPeriodicWave(real, imag, { disableNormalization: true }));
  }

  async function play() {
    document.dispatchEvent(new Event("sound-article-play"));
    stop();
    setError(false);
    let current: Playback | null = null;
    try {
      const Audio = window.AudioContext ?? window.webkitAudioContext;
      if (!Audio) throw new Error("Web Audio unavailable");
      const context = new Audio();
      current = { context, oscillator: context.createOscillator(), gain: context.createGain(), started: false };
      audio.current = current;
      current.oscillator.frequency.value = frequencies[0];
      updateWave(current);
      current.gain.gain.value = 0.15;
      current.oscillator.connect(current.gain);
      current.gain.connect(context.destination);
      await context.resume();
      if (audio.current !== current) return;
      current.oscillator.start();
      current.started = true;
      setPlaying(true);
    } catch {
      if (current && audio.current !== current) return;
      stop();
      setError(true);
    }
  }

  useEffect(() => { if (audio.current) updateWave(audio.current); }, [amplitudes, phase]);
  useEffect(() => () => stop(false), []);
  useEffect(() => {
    const hide = () => { if (document.hidden) stop(); };
    const halt = () => stop();
    document.addEventListener("sound-article-play", halt);
    document.addEventListener("visibilitychange", hide);
    return () => { document.removeEventListener("visibilitychange", hide); document.removeEventListener("sound-article-play", halt); };
  }, []);

  return <main className={`sound-lab-page wave-spectrum-lab${isTwoTonePreset ? " wave-spectrum-two-tone-lab" : ""}`}>
    <section className="sound-lab-hero">
      <div className="sound-lab-back-actions">
        <button className="sound-lab-back sound-lab-back-secondary" onClick={onBack}>{t("返回知识库", "Back to knowledge base", "知識ベースに戻る", "지식 모음으로 돌아가기")}</button>
        <button className="sound-lab-back" onClick={onBackToDetails}><ArrowLeft size={18} aria-hidden="true" />{t("返回详细内容", "Back to detailed guide", "詳しい解説に戻る", "상세 설명으로 돌아가기")}</button>
      </div>
      <h1>{waveSpectrumTopic.detail.lab!.title[language]}</h1>
      <p>{t("各分量在同一时刻相加；所有图示共用同一组振幅和相位参数。", "Components add at each instant; all plots share the same amplitudes and phases.", "各成分を同じ時刻で加算し、全図で同じ振幅と位相を使います。", "각 시점에서 성분을 더하며 모든 그래프가 같은 진폭과 위상을 사용합니다.")}</p>
      <nav className="wave-spectrum-preset-links" aria-label={t("实验情景", "Experiment scenarios", "実験シナリオ", "실험 시나리오")}>
        {isTwoTonePreset
          ? <a href={topicHref("wave-spectrum", "lab")}><ArrowLeft size={17} aria-hidden="true" />{t("返回自由三分量实验", "Back to free three-component lab", "自由な3成分実験に戻る", "자유 3성분 실험으로 돌아가기")}</a>
          : <a href={soundSpectrumFilmLabHref}><Activity size={17} aria-hidden="true" />{t("220 Hz + 440 Hz 双音实验", "220 Hz + 440 Hz two-tone experiment", "220 Hz + 440 Hz の二音実験", "220 Hz + 440 Hz 두 음 실험")}</a>}
      </nav>
    </section>
    <div className={`wave-spectrum-workbench${isTwoTonePreset ? " wave-spectrum-two-tone-workbench" : ""}`}>
      {isTwoTonePreset ? <section className="sound-lab-visual wave-spectrum-waveform-panel">
        <h2>{t("时域：合成波形", "Time: summed waveform", "時間：合成波形", "시간: 합성 파형")}</h2>
        <figure className="wave-spectrum-waveform-plot">
          <svg viewBox="0 0 420 150" role="img" aria-label={t("0-20 ms 合成波形", "0-20 ms summed waveform", "0-20 ms 合成波形", "0-20 ms 합성 파형")}>
            {[-waveformAmplitudeScale, 0, waveformAmplitudeScale].map(value => <g key={value}><line x1="44" x2="400" y1={75 - value / waveformAmplitudeScale * 55} y2={75 - value / waveformAmplitudeScale * 55} /><text x="36" y={79 - value / waveformAmplitudeScale * 55} textAnchor="end">{value.toFixed(1)}</text></g>)}
            {[0, 5, 10, 15, 20].map(timeMs => <text key={timeMs} x={44 + timeMs / waveformDurationMs * 356} y="143" textAnchor="middle">{timeMs}</text>)}
            <path className="wave-spectrum-sum-path" data-testid="wave-spectrum-waveform" data-time-scale="0-20ms" data-amplitude-scale="-0.30..0.30" data-amplitude-min="-0.30" data-amplitude-max="0.30" d={waveformPath} />
          </svg>
          <figcaption>{t("横轴固定 0–20 ms；纵轴固定 -0.30–0.30。单条曲线是各分量在每个时刻的线性和。", "Fixed x-axis: 0-20 ms; fixed y-axis: -0.30 to 0.30. The single curve is the pointwise linear sum.", "横軸は 0–20 ms 固定、縦軸は -0.30–0.30 固定。一本の曲線は各成分の時刻ごとの線形和です。", "가로축은 0-20 ms 고정, 세로축은 -0.30~0.30 고정입니다. 단일 곡선은 각 성분의 시점별 선형 합입니다.")}</figcaption>
        </figure>
      </section> : <div className="wave-spectrum-three-slot"><Suspense fallback={null}><WaveSpectrum3D language={language} amplitudes={amplitudes} phase={phase} frequencies={frequencies} phaseIndex={phaseIndex} /></Suspense></div>}
      <section className="sound-lab-visual wave-spectrum-spectrum-panel">
        <h2>{t("频域：幅度线谱", "Frequency: amplitude lines", "周波数：振幅線スペクトル", "주파수: 진폭 선 스펙트럼")}</h2>
        <figure className="wave-spectrum-plot">
          <svg viewBox="0 0 420 190" role="img" aria-label={t("理想幅度线谱", "Ideal amplitude line spectrum", "理想振幅線スペクトル", "이상적 진폭 선 스펙트럼")}>
            {[0, 0.1, 0.2, 0.3].map(a => <g key={a}><line x1="44" x2="400" y1={145 - a * 400} y2={145 - a * 400} /><text x="34" y={150 - a * 400} textAnchor="end">{a.toFixed(1)}</text></g>)}
            {[0, ...frequencies, 1000].map(f => <text key={f} x={44 + f * .356} y="174" textAnchor="middle">{f}</text>)}
            {amplitudes.map((a, i) => a > 0 ? <g key={i} data-testid={`spectrum-line-${i}`} data-amplitude={a}>
              <path stroke={colors[i]} d={`M${44 + frequencies[i] * .356},145 V${145 - a * 400}`} />
              <circle cx={44 + frequencies[i] * .356} cy={145 - a * 400} r="4" fill={colors[i]} />
            </g> : null)}
          </svg>
          <figcaption>{t("横轴：频率 Hz；纵轴：各正弦分量的峰值振幅 A，线性标度 0–0.30。", "X: frequency in Hz. Y: peak amplitude A per sine component, linear 0–0.30.", "横軸：周波数 Hz。縦軸：各正弦成分のピーク振幅 A、線形 0–0.30。", "가로축: 주파수 Hz. 세로축: 정현파별 피크 진폭 A, 선형 0–0.30.")}</figcaption>
        </figure>
        {!isTwoTonePreset && <>
          <dl className="wave-spectrum-values">
            <div><dt>RMS</dt><dd data-testid="wave-spectrum-rms">{rms.toFixed(3)}</dd></div>
            <div><dt>{t("峰值上界 ΣA", "Peak bound ΣA", "ピーク上限 ΣA", "피크 상한 ΣA")}</dt><dd>{amplitudes.reduce((a, b) => a + b, 0).toFixed(2)}</dd></div>
          </dl>
          <p className="wave-spectrum-caption">{t("这是已知系数的理想线谱，不是实际 FFT 测量，也不是功率谱密度。相位不显示在幅度谱里。", "These ideal lines come from known coefficients, not a measured FFT or power spectral density. Phase is not shown in an amplitude spectrum.", "既知の係数から描く理想線スペクトルで、実測 FFT やパワースペクトル密度ではありません。位相は振幅スペクトルに表示されません。", "알려진 계수로 그린 이상적 선 스펙트럼이며 실측 FFT나 파워 스펙트럼 밀도가 아닙니다. 진폭 스펙트럼에는 위상이 표시되지 않습니다.")}</p>
          <p className="wave-spectrum-caption">{t("改变 φ₃：合成形状变化，三条谱线与 RMS 不变。相位变化不保证能被听出。", "Change φ₃: the shape changes, while the three lines and RMS stay fixed. A phase change is not guaranteed to be audible.", "φ₃ を変えると合成形状は変わりますが、三本の線と RMS は一定です。位相差が必ず聞こえるとは限りません。", "φ₃를 바꾸면 합성 모양은 달라지지만 세 선과 RMS는 그대로입니다. 위상 차이가 반드시 들리는 것은 아닙니다.")}</p>
        </>}
      </section>
      <section className="sound-lab-panel wave-spectrum-controls-panel">
        <h2>{isTwoTonePreset ? t("440 Hz 控制", "440 Hz control", "440 Hz の調整", "440 Hz 조절") : t("分量控制", "Component controls", "成分の調整", "성분 조절")}</h2>
        {amplitudes.map((a, i) => (!isTwoTonePreset || i === 1) ? <label className="lab-control" key={i}>
          <span>{frequencies[i]} Hz · A{i + 1}<strong>{a.toFixed(2)}</strong></span>
          <input type="range" min="0" max={isTwoTonePreset ? 0.18 : 0.3} step="0.01" value={a} aria-label={`${frequencies[i]} Hz`} onChange={e => setAmplitudes(current => current.map((value, index) => index === i ? Number(e.target.value) : value))} />
        </label> : null)}
        {isTwoTonePreset && <p className="wave-spectrum-fixed-note">{t("固定：220 Hz · A₁ = 0.12；相位 = 0°。", "Fixed: 220 Hz · A1 = 0.12; phase = 0°.", "固定：220 Hz · A₁ = 0.12、位相 = 0°。", "고정: 220 Hz · A1 = 0.12, 위상 = 0°.")}</p>}
        {!isTwoTonePreset && <label className="lab-control"><span>{phaseFrequency} Hz · φ{phaseIndex + 1}<strong>{phase}°</strong></span><input type="range" min="0" max="360" step="15" value={phase} aria-label={`${phaseFrequency} Hz phase`} onChange={e => setPhase(Number(e.target.value))} /></label>}
        <div className="wave-spectrum-commands">
          <button className="sine-button" onClick={() => setAmplitudes(current => isTwoTonePreset ? current.map((_, index) => index === 0 ? twoToneInitialAmplitudes[0] : 0) : current.map((_, index) => index === 0 ? .25 : 0))}>{t("仅基频", "Fundamental only", "基本波のみ", "기본파만")}</button>
          <button className="sine-button" onClick={() => { setAmplitudes(defaultAmplitudes); if (!isTwoTonePreset) setPhase(0); }}><RotateCcw size={16} aria-hidden="true" />{t("重置", "Reset", "リセット", "초기화")}</button>
          <button className="sine-button" onClick={() => playing ? stop() : void play()}>{playing ? <Square size={16} aria-hidden="true" /> : <Play size={16} aria-hidden="true" />}{playing ? t("停止", "Stop", "停止", "정지") : t("播放", "Play", "再生", "재생")}</button>
        </div>
        {error && <p role="alert">{t("无法播放，请检查浏览器的音频权限后重试。", "Playback failed. Check browser audio permissions and retry.", "再生できません。ブラウザーの音声権限を確認してください。", "재생할 수 없습니다. 브라우저 오디오 권한을 확인하세요.")}</p>}
        {isTwoTonePreset && <>
          <dl className="wave-spectrum-values">
            <div><dt>RMS</dt><dd data-testid="wave-spectrum-rms">{rms.toFixed(3)}</dd></div>
            <div><dt>{t("峰值上界 ΣA", "Peak bound ΣA", "ピーク上限 ΣA", "피크 상한 ΣA")}</dt><dd>{amplitudes.reduce((a, b) => a + b, 0).toFixed(2)}</dd></div>
          </dl>
          <p className="wave-spectrum-caption">{t("这是已知系数的理想线谱，不是实际 FFT 测量，也不是功率谱密度。相位固定为 0°。", "These ideal lines come from known coefficients, not a measured FFT or power spectral density. Phase is fixed at 0°.", "既知の係数から描く理想線スペクトルで、実測 FFT やパワースペクトル密度ではありません。位相は 0° 固定です。", "알려진 계수로 그린 이상적 선 스펙트럼이며 실측 FFT나 파워 스펙트럼 밀도가 아닙니다. 위상은 0°로 고정됩니다.")}</p>
        </>}
        <p className="wave-spectrum-caption">{t("试听与图形共用系数，固定衰减至 15%，不自动归一化。先调低设备音量；如有背景音乐，请先暂停。切换语言保留参数，离开实验室停止播放。", "Audio uses the same coefficients at a fixed 15% gain, without auto-normalization. Start at low device volume and pause any background music. Language changes keep parameters; leaving stops playback.", "試聴は同じ係数を固定 15% のゲインで再生し、自動正規化しません。機器音量を下げ BGM を停止してください。言語切替では値を保持し、退出時に停止します。", "같은 계수를 고정 15% 게인으로 재생하며 자동 정규화하지 않습니다. 장치 음량을 낮추고 배경 음악을 멈추세요. 언어 전환은 값을 유지하고 나가면 재생을 멈춥니다.")}</p>
      </section>
    </div>
    <details className="sound-topic-section">
      <summary>{t("补充实验：同频信号的相消", "Additional experiment: same-frequency cancellation", "補足実験：同周波数信号の相殺", "추가 실험: 같은 주파수 신호의 상쇄")}</summary>
      <p>{t("此处 A、B 频率相同，不是上方的不同次谐波。振幅相等、相位差 180° 时，播放前合成的信号抵消；这不代表房间内处处都能消声。", "Here A and B share a frequency, unlike the harmonics above. Equal amplitudes at 180° cancel in the summed signal before playback, not everywhere in a room.", "ここではAとBは同周波数です。同振幅・180°で再生前の合成信号が相殺しますが、部屋全体の消音ではありません。", "여기서 A와 B는 같은 주파수입니다. 같은 진폭과 180°에서 재생 전 합성 신호가 상쇄되며 방 전체의 소음 제거는 아닙니다.")}</p>
      <SoundCompositionExperiment language={language} mode="sum" />
    </details>
  </main>;
}
