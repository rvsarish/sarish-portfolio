import { siteContent } from './assets/data';
import { useScrollReveal } from './shared/hooks';
import PointerGlow from './shared/PointerGlow';
import { Header } from './shared/ui';
import Hero from './widgets/Hero';
import { Story, Experience, FeaturedProject, Stack, Education, Contact } from './widgets/Sections';

function App() {
  useScrollReveal();

  return (
    <>
      <a className="skip-link" href="#main">{siteContent.accessibility.skipLink}</a>
      <div className="noise" aria-hidden="true" />
      <PointerGlow />
      <Header />
      <main id="main" tabIndex={-1}>
        <Hero />
        <Story />
        <Experience />
        <FeaturedProject />
        <Stack />
        <Education />
        <Contact />
      </main>

      <footer className="site-footer">
        <a className="brand" href="#top" aria-label={`${siteContent.profile.name}, ${siteContent.accessibility.backToTop}`}><span className="brand-mark">{siteContent.profile.monogram[0]}<span>/</span>{siteContent.profile.monogram[1]}</span></a>
        <p>{siteContent.profile.name.toUpperCase()} · {siteContent.profile.location.toUpperCase()}</p>
        <div><a href="#top" className="back-top">{siteContent.footer.backToTop}</a></div>
      </footer>
    </>
  );
}

export default App;
