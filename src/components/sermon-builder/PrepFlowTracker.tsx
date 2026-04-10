import { Lightbulb, BookOpen, List, PenTool, CheckCircle, Check } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { cn } from "@/lib/utils";

const stages = [
  { key: "idea", label: "Idea", sublabel: "What's on your heart", icon: Lightbulb, route: "/sermons" },
  { key: "study", label: "Study", sublabel: "Explore the text", icon: BookOpen, route: "/study" },
  { key: "outline", label: "Outline", sublabel: "Shape the structure", icon: List, route: "/sermons" },
  { key: "develop", label: "Develop", sublabel: "Build the message", icon: PenTool, route: "/sermons" },
  { key: "finalize", label: "Finalize", sublabel: "Ready to preach", icon: CheckCircle, route: "/sermons" },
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
    <div className="relative">
      {/* Connecting line */}
      <div className="absolute top-6 left-0 right-0 h-px bg-border/60 hidden md:block" />
      <div className="absolute top-6 left-0 h-px bg-accent/40 hidden md:block transition-all duration-700 ease-out"
        style={{ width: `${(currentIdx / (stages.length - 1)) * 100}%` }}
      />

      <div className="flex items-start justify-between relative">
        {stages.map((stage, i) => {
          const isComplete = i < currentIdx;
          const isCurrent = i === currentIdx;
          const isFuture = i > currentIdx;

          return (
            <button
              key={stage.key}
              onClick={() => {
                if (onStageClick) onStageClick(stage.key);
                else navigate(stage.route);
              }}
              className={cn(
                "flex flex-col items-center gap-2 group transition-all duration-300 relative z-10",
                isFuture && "opacity-30"
              )}
            >
              <div
                className={cn(
                  "h-12 w-12 rounded-2xl flex items-center justify-center transition-all duration-500",
                  isCurrent
                    ? "bg-accent text-accent-foreground shadow-lg shadow-accent/20 scale-110"
                    : isComplete
                    ? "bg-accent/15 text-accent"
                    : "bg-muted/60 text-muted-foreground"
                )}
              >
                {isComplete ? (
                  <Check className="h-4.5 w-4.5" />
                ) : (
                  <stage.icon className="h-4.5 w-4.5" />
                )}
              </div>
              <div className="text-center">
                <span
                  className={cn(
                    "text-xs font-medium block transition-colors",
                    isCurrent ? "text-accent" : isComplete ? "text-foreground" : "text-muted-foreground"
                  )}
                >
                  {stage.label}
                </span>
                <span className="text-[10px] text-muted-foreground/70 hidden lg:block mt-0.5">
                  {stage.sublabel}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export { stages, stageOrder };
