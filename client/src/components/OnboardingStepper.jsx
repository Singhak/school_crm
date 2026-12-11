import React from 'react';
import { MESSAGES } from '../constants/messages';

const STEPS = [
  { id: 1, label: MESSAGES.ONBOARDING_STEP_SCHOOL },
  { id: 2, label: MESSAGES.ONBOARDING_STEP_ADMIN },
  { id: 3, label: MESSAGES.ONBOARDING_STEP_CLASSES },
  { id: 4, label: MESSAGES.ONBOARDING_STEP_INVITE },
];

export default function OnboardingStepper({ currentStep = 1, maxCompletedStep = 1, onStepClick }) {
  const safeStep = Math.min(Math.max(Number(currentStep) || 1, 1), 4);
  const progressPercent = safeStep * 25;

  return (
    <div className="w-full space-y-4" data-testid="onboarding-stepper">
      <div className="flex items-center justify-between text-xs font-semibold">
        <span className="text-[var(--text-secondary)]">
          Step {safeStep} of {STEPS.length}
        </span>
        <span className="text-[var(--primary)]" data-testid="onboarding-progress-text">
          {progressPercent}% Complete
        </span>
      </div>

      <div className="h-2 w-full rounded-full bg-[var(--bg-surface)] overflow-hidden border border-[var(--border-color)]">
        <div
          className="h-full rounded-full bg-[#1E40AF] dark:bg-[#2563EB] transition-all duration-300"
          style={{ width: `${progressPercent}%` }}
          data-testid="onboarding-progress-bar"
        />
      </div>

      <div className="grid grid-cols-4 gap-2">
        {STEPS.map((step) => {
          const isActive = step.id === safeStep;
          const isDone = step.id < safeStep || step.id < maxCompletedStep;
          const canClick = typeof onStepClick === 'function' && step.id <= maxCompletedStep;

          return (
            <button
              key={step.id}
              type="button"
              disabled={!canClick}
              onClick={() => canClick && onStepClick(step.id)}
              className={`flex flex-col sm:flex-row items-center gap-1.5 sm:gap-2 p-2 rounded-[10px] border text-left transition-colors ${
                isActive
                  ? 'border-[#1E40AF] bg-[#EFF6FF] dark:bg-[#1E3A8A]/30 text-[#1E40AF] dark:text-blue-300'
                  : isDone
                  ? 'border-[#16A34A]/40 bg-[#F0FDF4] dark:bg-[#14532D]/20 text-[#16A34A] dark:text-emerald-300'
                  : 'border-[var(--border-color)] bg-[var(--bg-card)] text-[var(--text-secondary)]'
              } ${canClick ? 'cursor-pointer' : 'cursor-default'}`}
            >
              <span
                className={`h-6 w-6 shrink-0 rounded-full text-xs font-bold flex items-center justify-center ${
                  isActive
                    ? 'bg-[#1E40AF] text-white'
                    : isDone
                    ? 'bg-[#16A34A] text-white'
                    : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border border-[var(--border-color)]'
                }`}
              >
                {isDone && !isActive ? '✓' : step.id}
              </span>
              <span className="text-[11px] sm:text-xs font-semibold truncate w-full text-center sm:text-left">
                {step.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
