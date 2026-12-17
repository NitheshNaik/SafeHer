import { Link } from "react-router";
import { Page } from "../components/ui.jsx";

export default function NotFound() {
  return (
    <Page narrow title="We can't find that page" intro="The address may have changed, or it was typed wrong.">
      <Link to="/" className="btn">Go to the home page</Link>
    </Page>
  );
}
