import type { PageTransitionPhase } from '../App';
import { SOLUTIONS_RD_CONFIG } from '../data/solutionsSubpages';
import type { AimedModalState } from './AimedModals';
import { SolutionSubpageTemplate } from './SolutionSubpageTemplate';

interface SolutionsRdPageProps {
  onOpenModal: (modal: AimedModalState) => void;
  onNavigateSection: (sectionId: string) => void;
  transitionPhase?: PageTransitionPhase;
}

export function SolutionsRdPage({
  onOpenModal,
  onNavigateSection,
  transitionPhase = 'idle',
}: SolutionsRdPageProps) {
  return (
    <SolutionSubpageTemplate
      config={SOLUTIONS_RD_CONFIG}
      onOpenModal={onOpenModal}
      onNavigateSection={onNavigateSection}
      transitionPhase={transitionPhase}
    />
  );
}
