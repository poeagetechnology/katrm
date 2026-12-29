import { Link } from 'react-router-dom';
import { site } from '../siteConfig';
import { businessForHost } from '../subdomains';

/** A link to the group home, which on a business subdomain lives on the main domain. */
export default function HomeLink({ children, ...props }) {
  if (businessForHost()) return <a href={`${site.url}/`} {...props}>{children}</a>;
  return <Link to="/" {...props}>{children}</Link>;
}
