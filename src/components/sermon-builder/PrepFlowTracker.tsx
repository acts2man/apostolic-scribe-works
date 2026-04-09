import { Lightbulb, BookOpen, List, PenTool, CheckCircle, Check } from "lucide-react";
import { useNavigate } from "react-router-dom";

const stages = [
  { key: "idea", label: "Idea / Burden", icon: Lightbulb, route: "/sermons" },
  { key: "study", label: "Study", icon: BookOpen, route: "/study" },
  { key: "outline", label: "Outline", icon: List, route: "/sermons" },
  { key: "develop", label: "Develop", icon: PenTool, route: "/sermons" },
  { key: "finalize", label: "Finalize", icon: CheckCircle, route: "/sermons" },
];

const stageOrder = stages.map(s => s.key);

interface PrepFlowTrackerProps {
  currentStage: string;
  onStageClick?: (stage: string) => void;
}

export default function PrepFlowTracker({ currentStage, onStageClick }: PrepFlowTrackerProps) {
  const navigate = useNavigate();
  const currentIdx = stageOrder.indexOf(currentStage);

  return (
    <div className="glass-card p-4 md:p-5 animate-fade-in">
      <h3 className="text-[10px] font-semibold text-muted-foreground uppercase tracking-[0.15em] mb-4">
        Preparation Flow
      </h3>
      <div className="flex items-center justify-between gap-1">
        {stages.map((stage, i) => {
          const isComplete = i < currentIdx;
          const isCurrent = i === currentIdx;
          const isFuture = i > currentIdx;

          return (
            <div key={stage.key} className="flex items-center flex-1 last:flex-none">
              <button
                onClick={() => {
                  if (onStageClick) onStageClick(stage.key);
                  else navigate(stage.route);
                }}
                className={`flex flex-col items-center gap-1.5 group transition-all duration-200 ${
                  isFuture ? "opacity-35" : ""
                }`}
              >
                <div
                  className={`h-9 w-9 rounded-full flex items-center justify-center transition-all duration-300 ${
                    isCurrent
                      ? "bg-accent text-accent-foreground shadow-lg shadow-accent/25 scale-110"
                      : isComplete
                      ? "bg-accent/20 text-accent"
                      : "bg-muted text-muted-foreground"
                  }`}
                >
                  {isComplete ? (
                    <Check className="h-4 w-4" />
                  ) : (
                    <stage.icon className="h-4 w-4" />
                  )}
                </div>
                <span
                  className={`text-[10px] font-medium text-center leading-tight transition-colors ${
                    isCurrent
                      ? "text-accent font-semibold"
                      : isComplete
                      ? "text-foreground"
                      : "text-muted-foreground"
                  }`}
                >
                  {stage.label}
                </span>
              </button>
              {i < stages.length - 1 && (
                <div className="flex-1 mx-1 mt-[-18px] relative h-0.5">
                  <div className="absolute inset-0 bg-border rounded-full" />
                  <div
                    className="absolute inset-y-0 left-0 bg-accent/50 rounded-full transition-all duration-500"
                    style={{ width: i < currentIdx ? "100%" : "0%" }}
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export { stages, stageOrder };
