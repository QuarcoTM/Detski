import { sitePath } from "../../lib/site-path";
export default function Link({ href, ...props }) {
  return <a href={sitePath(href)} {...props} />;
}
export const useRouter = () => ({
  push: (url) => location.assign(sitePath(url)),
});
