import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, ArrowRight, Printer } from "lucide-react";
import LoadFailed from "@/components/LoadFailed";
import PageLoading from "@/components/PageLoading";
import { PaperView } from "@/components/study-builder/PaperView";
import { PrintDialog } from "@/components/study-builder/PrintDialog";
import { loadSample } from "@/data/sampleStudies";
import type { BibleLesson, BibleStudy } from "@/hooks/useBibleStudies";
import { AUDIENCE_LABEL, weeksLabel } from "@/lib/studyLesson";
import type { Paper } from "@/lib/studyPaper";
import "@/styles/app/studybuilder.css";

/** A finished study to read, print and copy the setup of. Nothing here is saved and nothing costs credits. */
export default function StudyBuilderSample() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { data, isLoading, error, refetch } = useQuery({ queryKey: ["sample-study", slug], queryFn: () => loadSample(slug), staleTime: Infinity });
  if (isLoading) return <PageLoading />;
  if (error) return <div className="mx mx-main sb"><LoadFailed what="this sample study" error={error} onRetry={() => void refetch()} /></div>;
  if (!data) {
    return (
      <div className="mx mx-main sb"><div className="mx-ecol">
        <h1 className="mx-v">This sample is not here</h1>
        <p className="mx-lede">The address is not quite right.</p>
        <button type="button" className="mx-btn" style={{ marginTop: 20 }} onClick={() => navigate("/study-builder")}>Back to Study Builder</button>
      </div></div>
    );
  }
  return <Sample key={slug} slug={slug!} {...data} />;
}

function Sample({ slug, study: made, lessons }: { slug: string; study: BibleStudy; lessons: BibleLesson[] }) {
  const navigate = useNavigate();
  // The names and the blanks chosen while printing last as long as the page is open.
  const [study, setStudy] = useState(made);
  const [at, setAt] = useState(0);
  const [paper, setPaper] = useState<Paper>("teacher");
  const [printing, setPrinting] = useState(false);
  const lesson = lessons[at];
  const open = (i: number) => { setAt(i); document.getElementById("main-content")?.scrollTo({ top: 0 }); };
  const like = () => navigate("/study-builder", { state: { like: slug } });

  return (
    <div className="mx mx-main sb sb-study">
      <button type="button" className="mx-backl" onClick={() => navigate("/study-builder")}><ArrowLeft /> Study Builder</button>
      <header className="sb-shead">
        <div>
          <p className="mx-eyebrow">Sample study · {weeksLabel(lessons.length)} · {AUDIENCE_LABEL[study.audience]}</p>
          <h1 className="mx-v sb-stitle">{study.title}</h1>
        </div>
        <button type="button" className="mx-btn mx-ghost" onClick={like}>Make one like this <ArrowRight /></button>
      </header>

      <div className="sb-desk">
        <nav className="sb-toc" aria-label="Weeks">
          {lessons.map((l, i) => (
            <button key={l.id} type="button" aria-current={i === at ? "true" : undefined} onClick={() => open(i)}>
              <span className="sb-num">{i + 1}</span>
              <span className="sb-toc-t"><strong>{l.title}</strong><small className="sb-toc-ref">{l.scripture}</small></span>
            </button>
          ))}
        </nav>
        <div className="sb-body">
          <div className="sb-bar">
            <div className="mx-seg" role="group" aria-label="Which paper">
              <button type="button" aria-pressed={paper === "teacher"} onClick={() => setPaper("teacher")}>Teacher’s guide</button>
              <button type="button" aria-pressed={paper === "student"} onClick={() => setPaper("student")}>Student handout</button>
            </div>
            <span className="sb-saved">Free to print and teach</span>
            <button type="button" className="mx-btn mx-lamp" onClick={() => setPrinting(true)}><Printer /> Print or download</button>
          </div>
          <PaperView study={study} lesson={lesson} content={lesson.content!} week={at + 1} of={lessons.length} paper={paper} editing={false} onContent={() => {}} onLesson={() => {}} />
          <div className="sb-under">
            {at < lessons.length - 1 && <button type="button" onClick={() => open(at + 1)}>Read week {at + 2} <ArrowRight /></button>}
            <button type="button" onClick={like}>Make one like this <ArrowRight /></button>
          </div>
        </div>
      </div>
      {printing && <PrintDialog open onOpenChange={setPrinting} {...{ study, lessons, paper }} current={lesson} onStudy={(p) => setStudy((s) => ({ ...s, ...p }))} />}
    </div>
  );
}
