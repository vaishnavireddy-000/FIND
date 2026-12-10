import { CheckCircle2, Clock, Flag, ShieldAlert } from 'lucide-react';
import type { AgentTimelineStep } from '../types';

interface AgentTimelineProps {
  steps: AgentTimelineStep[];
  title?: string;
}

export function AgentTimeline({ steps, title = 'Multi-Agent Orchestration Timeline' }: AgentTimelineProps) {
  return (
    <div className="border border-[#E7E2D8] dark:border-[#272522] rounded-xl bg-white dark:bg-[#121216] p-5">
      <div className="flex items-center justify-between gap-4 mb-4">
        <h3 className="text-sm font-semibold text-[#111114] dark:text-[#F5F2EB]">
          {title}
        </h3>
        <span className="text-xs font-mono text-stone-500 dark:text-stone-400 tabular-nums">
          {steps.filter((s) => s.status === 'completed').length} / {steps.length} stages completed
        </span>
      </div>

      <ol className="space-y-3">
        {steps.map((step, index) => {
          const Icon =
            step.status === 'completed'
              ? CheckCircle2
              : step.status === 'flagged'
                ? Flag
                : step.status === 'awaiting_human'
                  ? ShieldAlert
                  : Clock;
          const colorClass =
            step.status === 'completed'
              ? 'text-green-600 dark:text-green-400'
              : step.status === 'flagged'
                ? 'text-amber-600 dark:text-amber-400'
                : step.status === 'awaiting_human'
                  ? 'text-[#8A6623] dark:text-[#E5C98B]'
                  : 'text-stone-400 dark:text-stone-500';
          const statusLabel =
            step.status === 'completed'
              ? 'Completed'
              : step.status === 'flagged'
                ? 'Needs Review'
                : step.status === 'awaiting_human'
                  ? 'Human Approval Gate'
                  : 'Queued';

          return (
            <li
              key={`${step.agent}-${index}`}
              className="flex items-start gap-3 pb-3 border-b border-[#E7E2D8]/80 dark:border-[#272522] last:border-b-0 last:pb-0"
            >
              <Icon className={`w-4 h-4 mt-0.5 shrink-0 ${colorClass}`} aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-medium text-[#111114] dark:text-[#F5F2EB]">
                    {index + 1}. {step.agent}
                  </span>
                  <span className={`text-xs font-medium ${colorClass}`}>
                    {statusLabel}
                  </span>
                </div>
                <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
                  {step.role}
                </p>
                <p className="text-xs text-stone-700 dark:text-stone-300 mt-1 leading-relaxed">
                  {step.summary}
                </p>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
