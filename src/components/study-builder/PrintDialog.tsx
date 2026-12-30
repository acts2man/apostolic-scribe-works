import { useState } from "react";
import { Download, FileText, Loader2, Printer } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import type { BibleLesson, BibleStudy } from "@/hooks/useBibleStudies";
import { displayError } from "@/lib/edgeFunctionError";
import { fileName, readManuscript } from "@/lib/manuscriptDoc";
import { wordFile } from "@/lib/manuscriptWord";
import { openPrint, saveFile } from "@/lib/pdfPaper";
import { papersHtml } from "@/lib/studyWord";
import { drawPapers, paperFileName, type Paper } from "@/lib/studyPaper";

type Which = "teacher" | "student" | "both";

/** What to print, and what the paper says at the top. */
export function PrintDialog({ open, onOpenChange, study, lessons, current, paper, onStudy }: {
  open: boolean; onOpenChange: (o: boolean) => void; study: BibleStudy; lessons: BibleLesson[]; current: BibleLesson; paper: Paper;
  onStudy: (patch: Partial<Pick<BibleStudy, "church_name" | "teacher_name" | "show_blanks">>) => void;
}) {
  const written = lessons.filter((l) => l.content);
  const [which, setWhich] = useState<Which>(paper);
  const [all, setAll] = useState(false);
  const [church, setChurch] = useState(study.church_name);
  const [teacher, setTeacher] = useState(study.teacher_name);
  const [busy, setBusy] = useState<"print" | "save" | "word" | null>(null);

  const make = async (how: "print" | "save" | "word") => {
    setBusy(how);
    // At once, inside the tap: a phone's browser refuses a tab opened any later.
    const win = how === "print" ? openPrint() : null;
    try {
      const names = { church_name: church.trim(), teacher_name: teacher.trim() };
      if (names.church_name !== study.church_name || names.teacher_name !== study.teacher_name) onStudy(names);
      const picked = all ? written : [current];
      const papers: Paper[] = which === "both" ? ["teacher", "student"] : [which];
      if (how === "word") {
        const name = fileName(paperFileName(study, lessons, picked, papers).replace(/\.pdf$/, ""), "docx");
        saveFile(await wordFile(study.title, readManuscript(papersHtml({ ...study, ...names }, lessons, picked, papers))), name);
        toast.success("Saved to your downloads", { description: name });
        onOpenChange(false);
        return;
      }
      const { pdf } = await drawPapers({ ...study, ...names }, lessons, picked, papers);
      if (win) win.show(pdf);
      else {
        const name = paperFileName(study, lessons, picked, papers);
        pdf.save(name);
        toast.success("Saved to your downloads", { description: name });
      }
      onOpenChange(false);
    } catch (e) {
      win?.cancel();
      toast.error(displayError(e, "The papers could not be made. Please try again."));
    } finally {
      setBusy(null);
    }
  };

  const pick = (on: boolean, label: string, onClick: () => void) => <button type="button" className="mx-chip" aria-pressed={on} onClick={onClick}>{label}</button>;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="mx sb-dialog">
        <p className="mx-eyebrow">Print or download</p>
        <DialogTitle className="sb-dialog-t">Ready for <em>class</em></DialogTitle>
        <DialogDescription className="sr-only">Choose the papers to print, and the names at the top of them.</DialogDescription>

        <span className="mx-f-label">Papers</span>
        <div className="mx-chips">
          {pick(which === "teacher", "Teacher’s guide", () => setWhich("teacher"))}
          {pick(which === "student", "Student handout", () => setWhich("student"))}
          {pick(which === "both", "Both", () => setWhich("both"))}
        </div>
        {written.length > 1 && (
          <>
            <span className="mx-f-label">Weeks</span>
            <div className="mx-chips">
              {pick(!all, `Week ${lessons.findIndex((l) => l.id === current.id) + 1} only`, () => setAll(false))}
              {pick(all, `All ${written.length} written weeks`, () => setAll(true))}
            </div>
          </>
        )}
        <div className="sb-two">
          <label><span className="mx-f-label">Church or class name</span><input className="mx-field" value={church} maxLength={120} placeholder="At the top of the page" onChange={(e) => setChurch(e.target.value)} /></label>
          <label><span className="mx-f-label">Teacher</span><input className="mx-field" value={teacher} maxLength={120} placeholder="On the teacher’s guide" onChange={(e) => setTeacher(e.target.value)} /></label>
        </div>
        <label className="sb-switch">
          <input type="checkbox" role="switch" checked={study.show_blanks} aria-checked={study.show_blanks} onChange={(e) => onStudy({ show_blanks: e.target.checked })} />
          <span className="track" aria-hidden="true"><i /></span>
          <span><b>Fill in the blank</b><small>{study.show_blanks ? "Students write the answers in; yours are underlined." : "The handout prints with every word filled in."}</small></span>
        </label>

        <p className="sb-remind">Read each lesson through, with your Bible open, before you teach it.</p>
        <div className="sb-dialog-acts">
          <button type="button" className="mx-btn mx-lamp" disabled={!!busy} onClick={() => void make("print")}>{busy === "print" ? <Loader2 className="animate-spin" /> : <Printer />} Print</button>
          <button type="button" className="mx-btn mx-ghost" disabled={!!busy} onClick={() => void make("save")}>{busy === "save" ? <Loader2 className="animate-spin" /> : <Download />} Download PDF</button>
          <button type="button" className="mx-btn mx-ghost" disabled={!!busy} onClick={() => void make("word")}>{busy === "word" ? <Loader2 className="animate-spin" /> : <FileText />} Download Word</button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
