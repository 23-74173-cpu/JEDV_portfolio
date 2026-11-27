import { renderToString } from 'react-dom/server';
import App from './App';
import { caseStudyPaths, getRouteMeta } from './seo';

export function render(pathname = '/'): string {
  return renderToString(<App initialPath={pathname} />);
}

export { caseStudyPaths, getRouteMeta };
