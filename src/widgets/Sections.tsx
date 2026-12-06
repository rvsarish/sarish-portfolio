import { siteContent } from '../assets/data';
import { Icon, ExternalLink, CopyCard, TiltCard } from '../shared/ui';

const {
  profile,
  accessibility,
  story,
  experience,
  projects,
  githubCard,
  skills,
  education,
  contact,
} = siteContent;

// ---------------------------------------------------------------------------
// Story — background narrative section
// ---------------------------------------------------------------------------

export function Story() {
  return (
    <section className="story section" id="story">
      <div className="section-index" data-reveal><span>{story.index}</span> {story.kicker}</div>
      <div className="story-content" data-reveal>
        <p className="story-lead">
          {story.lead} <em>{story.leadEmphasis}</em>
        </p>
        <div className="story-detail">
          {story.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
          <div className="location-line"><Icon name="map" size={17} />{` ${story.location}`}</div>
        </div>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// Experience — work timeline
// ---------------------------------------------------------------------------

export function Experience() {
  return (
    <section className="experience section" id="experience">
      <div className="section-heading experience-heading" data-reveal>
        <div className="section-index"><span>{experience.index}</span> {experience.kicker}</div>
        <h2>{experience.title}</h2>
        <p>{experience.description}</p>
      </div>
      <div className="timeline">
        {experience.roles.map((item, index) => (
          <article className="timeline-item" key={item.company} data-reveal>
            <div className="timeline-marker"><span>{String(index + 1).padStart(2, '0')}</span></div>
            <div className="timeline-period">{item.period}</div>
            <div className="timeline-content">
              <div className="timeline-title">
                <h3>
                  {item.logo && (
                    <img
                      className={`company-logo${item.logoInk === 'light' ? ' company-logo--dark' : ''}`}
                      src={item.logo}
                      alt=""
                    />
                  )}
                  {item.company}
                  {item.current && <span className="current-badge">{experience.currentBadge}</span>}
                  {item.intern && <span className="intern-badge">{experience.internshipBadge}</span>}
                </h3>
                <p>{item.role}</p>
              </div>
              <p className="timeline-description">{item.description}</p>
            </div>
          </article>
        ))}
        <details className="earlier" data-reveal>
          <summary><span><b>+</b> {experience.earlierRolesLabel}</span><small>{experience.earlierRolesPeriod}</small><Icon name="chevron" size={20} /></summary>
          <div className="earlier-content">
            {experience.earlierRoles.map((role) => (
              <article key={role.company}>
                <span>{role.period}</span>
                <div><h4><img className="company-logo" src={role.logo} alt="" />{role.company}</h4><p>{role.description}</p></div>
              </article>
            ))}
          </div>
        </details>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// Projects and skills
// ---------------------------------------------------------------------------

export function FeaturedProject() {
  const featured = projects.entries.find((project) => project.variant !== 'note');
  const notes = projects.entries.filter((project) => project !== featured);

  return (
    <section className="work section" id="work">
      <div className="section-index" data-reveal><span>{projects.index}</span> {projects.kicker}</div>
      <div className="work-intro" data-reveal>
        <h2>{projects.title}</h2>
        <p>{projects.description}</p>
      </div>

      <div className="work-projects">
        {featured && (
          <article className="work-feature">
            <TiltCard className="work-card">
              <div data-reveal>
                <div className="work-grid-art" aria-hidden="true">
                  <div className="work-orbit orbit-a" /><div className="work-orbit orbit-b" />
                  <span className="work-core">{profile.monogram.join('/')}</span>
                </div>
                <div className="work-copy">
                  <div className="section-index"><span>01</span> {projects.featuredLabel}</div>
                  <h3>{featured.title}<br /><em>{featured.accent}</em></h3>
                  <p>{featured.description}</p>
                  {featured.href && (
                    <ExternalLink href={featured.href} className="button button-light" icon="github">
                      {featured.linkLabel ?? projects.defaultLinkLabel}
                    </ExternalLink>
                  )}
                </div>
                <div className="work-meta">
                  <span>{featured.stack.join(' · ').toUpperCase()}</span>
                  <span>{projects.deploymentLabel}</span>
                </div>
              </div>
            </TiltCard>
          </article>
        )}

        <div className="work-aside">
          {notes.map((project, index) => (
            <TiltCard variant="note" className="work-note-card" key={project.title} data-reveal style={{ transitionDelay: `${index * 100}ms` }}>
              <div className="work-note-head">
                <span className="work-note-tag">{projects.noteTag}</span>
                <span>0{index + 2}</span>
              </div>
              <h3>{project.title}<br /><em>{project.accent}</em></h3>
              <p>{project.description}</p>
              <div className="work-note-meta"><span>{project.stack.join(' · ')}</span></div>
              {project.href && (
                <ExternalLink href={project.href} className="text-link" icon="arrow">
                  {project.linkLabel ?? projects.defaultLinkLabel}
                </ExternalLink>
              )}
            </TiltCard>
          ))}

          <a
            className="work-github-card"
            href={siteContent.links.github.url}
            target="_blank"
            rel="noreferrer"
            data-reveal
          >
            <Icon name="github" size={26} />
            <h3>{githubCard.heading}<br /><em>{githubCard.headingEmphasis}</em></h3>
            <p>{githubCard.description}</p>
            <span className="text-link">{siteContent.links.github.cardLabel} <Icon name="arrow" size={16} /></span>
          </a>
        </div>
      </div>
    </section>
  );
}

export function Stack() {
  return (
    <section className="stack section" id="stack">
      <div className="section-index" data-reveal><span>{skills.index}</span> {skills.kicker}</div>
      <div className="stack-intro" data-reveal>
        <h2>{skills.title}</h2>
        <p>{skills.description}</p>
      </div>
      <div className="stack-grid">
        {skills.groups.map((group, index) => (
          <TiltCard className="stack-card" key={group.title}>
            <div data-reveal style={{ transitionDelay: `${index * 100}ms` }}>
              <div className="stack-card-heading">
                <span><Icon name={group.icon} size={23} /></span>
                <h3>{group.title}</h3>
                <small>0{index + 1}</small>
              </div>
              <div className="skill-list">
                {group.groups.map(([label, list]) => (
                  <div className="skill-row" key={label}>
                    <span>{label}</span><p>{list}</p>
                  </div>
                ))}
              </div>
            </div>
          </TiltCard>
        ))}
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// Education, certifications, and contact
// ---------------------------------------------------------------------------

export function Education() {
  return (
    <section className="education section" id="education">
      <div className="section-heading" data-reveal>
        <div className="section-index"><span>{education.index}</span> {education.kicker}</div>
        <h2>{education.title}</h2>
        <p>{education.description}</p>
      </div>
      <div className="education-grid">
        <div className="education-card" data-reveal>
          <span className="mono-label">{education.foundationLabel}</span>
          <div className="education-monogram">{education.degreeMark[0]}<span>{education.degreeMark[1]}</span></div>
          <h3>{education.degree}</h3>
          <p>{education.institution}</p>
          <span className="education-period">{education.period}</span>
        </div>
        <div className="education-highlights" data-reveal>
          {education.highlights.map((highlight) => (
            <article key={highlight.title}>
              <span className="mono-label">{highlight.label}</span>
              <h4>{highlight.title}</h4>
              <p>{highlight.description}</p>
            </article>
          ))}
        </div>
      </div>
      <div className="certification-strip" data-reveal>
        <span>{education.certificationsLabel}</span>
        {education.certifications.map((certification) => (
          <div key={certification.name}><i>{certification.abbreviation}</i> {certification.name}</div>
        ))}
      </div>
    </section>
  );
}

export function Contact() {
  return (
    <section className="contact section" id="contact">
      <div className="contact-kicker" data-reveal><span className="status-dot" /> {contact.kicker}</div>
      <h2 data-reveal>{contact.heading} <em>{contact.headingEmphasis}</em></h2>
      <div className="contact-grid" data-reveal>
        {contact.methods.map((method) => 'href' in method ? (
          <a className="contact-card" href={method.href} target="_blank" rel="noopener noreferrer" key={method.label}>
            <span className="contact-icon"><Icon name={method.icon} size={19} /></span>
            <div><small>{method.label}</small><p>{method.value}</p></div>
            <span className="sr-only">{accessibility.opensInNewTab}</span>
          </a>
        ) : (
          <CopyCard icon={method.icon} label={method.label} value={method.value} key={method.label} />
        ))}
      </div>
    </section>
  );
}
