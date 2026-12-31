import portfolio from '../../../content/portfolio.json' with { type: 'json' };
import { samplePosts } from './sample-posts.ts';

/** What the site under test is built from; playwright.config.ts hands it to the build. */
export default { ...portfolio, posts: samplePosts };
