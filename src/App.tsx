import { useCallback, useEffect, useState } from 'react';
import { AboutPage } from './components/AboutPage';
import { AimedFooter } from './components/AimedFooter';
import { AimedHeader, type AimedPageView } from './components/AimedHeader';
import { AimedModals, type AimedModalState } from './components/AimedModals';
import { MascotAssistantWidget } from './components/MascotAssistantWidget';
import { type AppRoute } from './components/Navbar';
import { OntoMedPage } from './components/OntoMedPage';
import { SolutionsRdPage } from './components/SolutionsRdPage';
import HomePage from './pages/HomePage';
import {
  CasesPage,
  CoveragePage,
  OntologyPage,
} from './pages/SecondaryPages';

function parseHashRoute(): {
  route: AppRoute;
  pageView: AimedPageView;
  dom?: string | null;
  node?: string | null;
} {
  const raw = window.location.hash.replace(/^#/, '') || '/';
  const [pathPart, queryPart] = raw.split('?');
  const params = new URLSearchParams(queryPart || '');

  if (pathPart === '/about') {
    return { route: '/', pageView: 'about' };
  }
  if (pathPart === '/solutions-rd') {
    return { route: '/', pageView: 'solutions-rd' };
  }
  if (pathPart === '/ontology') {
    return {
      route: '/ontology',
      pageView: 'ontology',
      dom: params.get('dom'),
      node: params.get('node'),
    };
  }
  if (pathPart === '/agents') {
    return { route: '/agents', pageView: 'luoshu' };
  }
  if (pathPart === '/coverage') {
    return { route: '/coverage', pageView: 'coverage' };
  }
  if (pathPart === '/cases') {
    return { route: '/cases', pageView: 'cases' };
  }
  return { route: '/', pageView: 'home' };
}

export default function App() {
  const [navState, setNavState] = useState(parseHashRoute);
  const [activeModal, setActiveModal] = useState<AimedModalState>(null);

  useEffect(() => {
    const onHashChange = () => setNavState(parseHashRoute());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = useCallback(
    (route: AppRoute, params?: { dom?: string; node?: string }) => {
      const search = new URLSearchParams();
      if (params?.dom) search.set('dom', params.dom);
      if (params?.node) search.set('node', params.node);
      const q = search.toString();
      const targetHash = `#${route}${q ? `?${q}` : ''}`;
      if (window.location.hash !== targetHash) {
        window.location.hash = targetHash;
      } else {
        setNavState(parseHashRoute());
      }
      window.scrollTo({ top: 0, behavior: 'auto' });
    },
    [],
  );

  const handleNavigateSection = useCallback((sectionId: string) => {
    if (sectionId === 'about-page') {
      window.location.hash = '#/about';
      window.scrollTo({ top: 0, behavior: 'auto' });
      return;
    }
    if (sectionId === 'solutions-rd') {
      window.location.hash = '#/solutions-rd';
      window.scrollTo({ top: 0, behavior: 'auto' });
      return;
    }
    if (sectionId === 'ontology-page') {
      window.location.hash = '#/ontology';
      window.scrollTo({ top: 0, behavior: 'auto' });
      return;
    }
    if (sectionId === 'luoshu-page') {
      window.location.hash = '#/agents';
      window.scrollTo({ top: 0, behavior: 'auto' });
      return;
    }

    // Home section anchor
    const jumpToTarget = () => {
      if (sectionId === 'chapter-01') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      if (sectionId === 'chapter-trial') {
        const footer = document.getElementById('chapter-07-footer');
        const target =
          footer?.previousElementSibling ??
          footer ??
          document.getElementById('chapter-07');
        if (target) {
          const top = Math.max(
            0,
            target.getBoundingClientRect().top + window.scrollY - 140,
          );
          window.scrollTo({ top, behavior: 'smooth' });
        }
        return;
      }
      const el = document.getElementById(sectionId);
      if (el) {
        const top = Math.max(0, el.getBoundingClientRect().top + window.scrollY - 72);
        window.scrollTo({ top, behavior: 'smooth' });
      }
    };

    if (navState.pageView !== 'home') {
      window.location.hash = '#/';
      requestAnimationFrame(() => requestAnimationFrame(jumpToTarget));
    } else {
      jumpToTarget();
    }
  }, [navState.pageView]);

  const handleSearchSubmit = useCallback((query: string) => {
    setActiveModal({ kind: 'search', query });
  }, []);

  const handleHomeOpenModal = useCallback((modal: AimedModalState) => {
    if (modal?.kind === 'luoshu') {
      window.location.hash = '#/agents';
      window.scrollTo({ top: 0, behavior: 'auto' });
      return;
    }
    setActiveModal(modal);
  }, []);

  return (
    <div className="min-h-screen bg-[#0B192C] text-[#E6F1F5]">
      <AimedHeader
        activePage={navState.pageView}
        onNavigateSection={handleNavigateSection}
        onOpenModal={setActiveModal}
        onSearchSubmit={handleSearchSubmit}
      />

      {navState.pageView === 'home' && (
        <HomePage
          onNavigate={navigate}
          onNavigateSection={handleNavigateSection}
          onOpenModal={handleHomeOpenModal}
        />
      )}

      {navState.pageView === 'about' && (
        <AboutPage
          onOpenModal={setActiveModal}
          onNavigateSection={handleNavigateSection}
        />
      )}

      {navState.pageView === 'solutions-rd' && (
        <SolutionsRdPage
          onOpenModal={setActiveModal}
          onNavigateSection={handleNavigateSection}
        />
      )}

      {navState.pageView === 'ontology' && (
        <>
          <OntologyPage
            initialDom={navState.dom}
            initialNode={navState.node}
            onNavigate={navigate}
          />
          <AimedFooter
            onNavigateSection={handleNavigateSection}
            onOpenModal={setActiveModal}
            showConversionRibbon={false}
            transparentBackdrop={false}
          />
        </>
      )}

      {navState.pageView === 'luoshu' && (
        <OntoMedPage
          onNavigate={navigate}
          onNavigateSection={handleNavigateSection}
          onOpenModal={setActiveModal}
        />
      )}

      {navState.pageView === 'coverage' && (
        <>
          <CoveragePage onNavigate={navigate} />
          <AimedFooter
            onNavigateSection={handleNavigateSection}
            onOpenModal={setActiveModal}
            showConversionRibbon={true}
            transparentBackdrop={false}
          />
        </>
      )}

      {navState.pageView === 'cases' && (
        <>
          <CasesPage onOpenDemo={() => setActiveModal({ kind: 'demo' })} />
          <AimedFooter
            onNavigateSection={handleNavigateSection}
            onOpenModal={setActiveModal}
            showConversionRibbon={true}
            transparentBackdrop={false}
          />
        </>
      )}

      <AimedModals
        modal={activeModal}
        onClose={() => setActiveModal(null)}
        onOpenModal={setActiveModal}
        onJumpToSection={handleNavigateSection}
      />

      <MascotAssistantWidget
        onNavigateSection={handleNavigateSection}
        onOpenOntology={() => setActiveModal({ kind: 'ontology' })}
      />
    </div>
  );
}
