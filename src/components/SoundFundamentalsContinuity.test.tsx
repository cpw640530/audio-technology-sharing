import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Language } from "../content/knowledge";
import { traditional } from "../content/traditional";
import { AudioUnitsPage } from "./AudioUnitsPage";
import { DigitalAudioPage } from "./DigitalAudioPage";
import { ListeningMetricsPage } from "./ListeningMetricsPage";
import { SoundTopicPage } from "./SoundTopicPage";
import { WaveSpectrumPage } from "./WaveSpectrumPage";

afterEach(cleanup);

const languages: Language[] = ["zh", "zh-Hant", "en", "ja", "ko"];
const continuityMarkers: Record<Language, RegExp> = {
  zh: /结论是：|本篇的结论是：|本篇回答了|未解的具体问题是：/,
  "zh-Hant": /結論是：|本篇的結論是：|本篇回答了|未解的具體問題是：/,
  en: /The conclusion is:|This guide answered|The unresolved question is:/,
  ja: /結論は、|この章の結論は、|この章では三つの問いに答えました|未解決の問いは、/,
  ko: /결론은|이 글의 결론은|이 글은 세 가지 질문에 답했습니다|아직 남은 질문은/
};

const pages: { name: string; closingHeading: Record<Language, string>; render: (language: Language) => JSX.Element }[] = [
  {
    name: "sound-wave",
    closingHeading: { zh: "带着三个问题回看", "zh-Hant": traditional("带着三个问题回看"), en: "Check your understanding", ja: "三つの問いで振り返る", ko: "세 질문으로 돌아보기" },
    render: language => <SoundTopicPage language={language} onBack={vi.fn()} onOpenLab={vi.fn()} onOpenNext={vi.fn()} />
  },
  {
    name: "wave-spectrum",
    closingHeading: { zh: "从读图到数字表示", "zh-Hant": traditional("从读图到数字表示"), en: "From plots to digital representation", ja: "図を読むことからデジタル表現へ", ko: "그래프 읽기에서 디지털 표현으로" },
    render: language => <WaveSpectrumPage language={language} onBack={vi.fn()} onOpenLab={vi.fn()} onPrevious={vi.fn()} onNext={vi.fn()} relatedTopics={null} />
  },
  {
    name: "sampling-quantization",
    closingHeading: { zh: "把结论交给下一层", "zh-Hant": traditional("把结论交给下一层"), en: "Carry the conclusion to the next layer", ja: "結論を次の層へ渡す", ko: "결론을 다음 계층으로 전달하기" },
    render: language => <DigitalAudioPage language={language} onBack={vi.fn()} onOpenLab={vi.fn()} onOpenPrevious={vi.fn()} onOpenNext={vi.fn()} relatedTopics={null} />
  },
  {
    name: "audio-units",
    closingHeading: { zh: "把参考量带回听感", "zh-Hant": traditional("把参考量带回听感"), en: "Carry references into listening", ja: "基準値を聴感へつなぐ", ko: "기준을 청감으로 연결하기" },
    render: language => <AudioUnitsPage language={language} onBack={vi.fn()} onOpenLab={vi.fn()} onOpenPrevious={vi.fn()} onOpenNext={vi.fn()} relatedTopics={null} />
  },
  {
    name: "listening-metrics",
    closingHeading: { zh: "怎样做可信的听感评价", "zh-Hant": traditional("怎样做可信的听感评价"), en: "How to make listening evaluation credible", ja: "信頼できる聴感評価の進め方", ko: "신뢰할 수 있는 청감 평가 방법" },
    render: language => <ListeningMetricsPage language={language} onBack={vi.fn()} onOpenLab={vi.fn()} onOpenPrevious={vi.fn()} relatedTopics={null} />
  }
];

describe.each(pages)("$name learning continuity", ({ closingHeading, render: renderPage }) => {
  it.each(languages)("keeps the ending complete in %s", language => {
    const { container } = render(renderPage(language));
    const heading = screen.getByRole("heading", { name: closingHeading[language] });
    const section = heading.closest("section");
    expect(section).not.toBeNull();
    expect(section).toHaveTextContent(continuityMarkers[language]);
  });
});
