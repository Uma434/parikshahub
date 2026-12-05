import amqp, { Channel, Connection } from "amqplib";
let connection: Connection | undefined;
let channel: Channel | undefined;
export async function getChannel() {
  if (channel) return channel;
  const url = process.env.AMQP_URL || "amqp://localhost:5672";
  connection = await amqp.connect(url);
  channel = await connection.createChannel();
  await channel.assertQueue("pariksha.events", { durable: true });
  return channel;
}
export async function publish(type: string, payload: unknown) {
  const ch = await getChannel();
  ch.sendToQueue("pariksha.events", Buffer.from(JSON.stringify({ type, payload, at: new Date().toISOString() })), { persistent: true });
}
