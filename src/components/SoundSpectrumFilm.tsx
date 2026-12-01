import { useState } from "react";
import type { Language } from "../content/knowledge";
import { text } from "../content/language";
import { soundSpectrumFilmLabHref } from "../content/topicRoutes";

// An ordinary checkout has no film. Only offer a player if a source was supplied.
const localFilms = import.meta.glob<string>("../../outputs/audio-fundamentals-joined/音频基础-从声音到频谱.mp4", {
  eager: true, query: "?url", import: "default"
});
const filmSource = import.meta.env.VITE_SOUND_SPECTRUM_VIDEO_URL?.trim() || Object.values(localFilms)[0];

export function SoundSpectrumFilm({ language, src = filmSource }: { language: Language; src?: string }) {
  const [open, setOpen] = useState(false);
  const [failed, setFailed] = useState(false);
  if (!src) return null;
  const t = (zh: string, en: string, ja: string, ko: string) => text(language, zh, en, ja, ko);
  return <details className="sound-spectrum-film" onToggle={event => {
    setOpen(event.currentTarget.open);
    if (!event.currentTarget.open) setFailed(false);
  }}>
    <summary>{t("可选短片：从声音到频谱", "Optional film: From sound to spectrum", "短編動画：音からスペクトルへ", "선택 영상: 소리에서 스펙트럼까지")}
      <small>{t("1:33 · 中文配音及字幕", "1:33 · Mandarin audio, Chinese captions", "1:33 · 中国語音声・字幕", "1:33 · 중국어 음성 및 자막")}</small>
    </summary>
    {open && <>
      {failed ? <p role="status">{t("视频暂时无法播放，仍可直接进入实验。", "The film is unavailable. You can still try the experiment.", "動画を再生できません。実験には進めます。", "영상을 재생할 수 없습니다. 실험은 계속 이용할 수 있습니다.")}</p> :
        <video aria-label={t("从声音到频谱", "From sound to spectrum", "音からスペクトルへ", "소리에서 스펙트럼까지")} controls playsInline preload="none" src={src} onError={() => setFailed(true)} />}
      <a href={soundSpectrumFilmLabHref}>{t("试一试片中的 220 Hz + 440 Hz", "Try the film’s 220 Hz + 440 Hz mix", "動画と同じ 220 Hz + 440 Hz を試す", "영상의 220 Hz + 440 Hz 실험하기")}</a>
    </>}
  </details>;
}
