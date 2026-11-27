import { projects } from './data';
import type { Project, ProjectCaseStudy } from './data';

export const SITE_URL = 'https://jedvportfolio.vercel.app';
export const HOME_TITLE = 'John Eduard De Villa — Data Engineering, Backend & IT Portfolio';
export const HOME_DESCRIPTION =
  'Portfolio of John Eduard De Villa, a full-stack developer focused on data engineering, backend systems, and IT. Builder of HILOM EHR, LayRate IoT monitoring, and CHS SC–UIM. Open to opportunities in Japan.';

export type CaseStudyProject = Project & { caseStudy: ProjectCaseStudy };

export const caseStudyProjects = projects.filter(
  (project): project is CaseStudyProject => Boolean(project.caseStudy),
);

export const caseStudyPaths = caseStudyProjects.map((project) => `/projects/${project.id}`);

export type RouteMeta = {
  title: string;
  description: string;
  canonical: string;
  ogTitle: string;
  ogDescription: string;
  ogType: 'website' | 'article';
  jsonLd?: Record<string, unknown>;
};

export function getRouteMeta(pathname = '/'): RouteMeta {
  const clean = pathname.replace(/\/+$/, '') || '/';
  const match = clean.match(/^\/projects\/([^/]+)$/);
  if (match) {
    const project = caseStudyProjects.find((entry) => entry.id === match[1].toLowerCase());
    if (project) {
      const title = `${project.title} — Case Study | John Eduard De Villa`;
      const description = `${project.subtitle}. ${project.outcome}. Role: ${project.role}. Stack: ${project.stack.join(', ')}.`;
      return {
        title,
        description,
        canonical: `${SITE_URL}/projects/${project.id}`,
        ogTitle: title,
        ogDescription: description,
        ogType: 'article',
        jsonLd: {
          '@context': 'https://schema.org',
          '@type': 'CreativeWork',
          name: project.title,
          description,
          url: `${SITE_URL}/projects/${project.id}`,
          author: {
            '@type': 'Person',
            name: 'John Eduard De Villa',
            url: SITE_URL,
          },
          about: project.categories,
          keywords: project.stack.join(', '),
        },
      };
    }
  }
  return {
    title: HOME_TITLE,
    description: HOME_DESCRIPTION,
    canonical: `${SITE_URL}/`,
    ogTitle: HOME_TITLE,
    ogDescription: HOME_DESCRIPTION,
    ogType: 'website',
  };
}
