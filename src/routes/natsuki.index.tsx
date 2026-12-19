import { createFileRoute } from "@tanstack/react-router";
import { PictureFeed } from "@/components/picture-feed";

export const Route = createFileRoute("/natsuki/")({
  component: NatsukiFeed,
});

function NatsukiFeed() {
  return <PictureFeed character="natsuki" />;
}
