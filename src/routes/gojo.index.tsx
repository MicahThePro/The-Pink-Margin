import { createFileRoute } from "@tanstack/react-router";
import { PictureFeed } from "@/components/picture-feed";

export const Route = createFileRoute("/gojo/")({
  component: GojoFeed,
});

function GojoFeed() {
  return <PictureFeed character="gojo" />;
}
