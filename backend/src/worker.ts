import "dotenv/config";
import { getChannel } from "./queue";

async function main() {
  const ch = await getChannel();
  await ch.prefetch(10);
  console.log("Worker listening on pariksha.events");
  ch.consume("pariksha.events", async msg => {
    if (!msg) return;
    try {
      const event = JSON.parse(msg.content.toString());
      // Extend this consumer with durable job handlers (PDF creation, scan processing, etc.).
      console.log("processed event", event.type, event.payload);
      ch.ack(msg);
    } catch (err) {
      console.error("event failed", err);
      ch.nack(msg, false, false); // poison messages are rejected; add a DLQ in production.
    }
  });
}
main().catch(err => { console.error(err); process.exit(1); });
