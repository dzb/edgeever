import { test } from "bun:test";
import assert from "node:assert/strict";
import { consumeProviderEventStream } from "./provider-event-stream";

const encode = (s) => new TextEncoder().encode(s);
function openStream() {
  let controller;
  const body = new ReadableStream({ start(value) { controller = value; } });
  return { body, controller };
}

test("dispatches CRLF events while the connection remains open", async () => {
  const { body, controller } = openStream();
  const seen = [];
  const consumed = consumeProviderEventStream(body, (p) => seen.push(p));
  controller.enqueue(encode("data: 7\r"));
  controller.enqueue(encode("\n\r\n"));
  try {
    await new Promise(resolve => setTimeout(resolve, 0));
    assert.deepEqual(seen, [7]);
  } finally {
    controller.close();
    await consumed;
  }
});

test("joins one SSE event's data fields before decoding JSON", async () => {
  const { body, controller } = openStream();
  const seen = [];
  controller.enqueue(encode('data: {"n":\ndata: 1}\n\n'));
  controller.close();
  await consumeProviderEventStream(body, (p) => seen.push(p));
  assert.deepEqual(seen, [{ n: 1 }]);
});

test("consumer failure reaches the caller", async () => {
  const { body, controller } = openStream();
  controller.enqueue(encode("data: 7\n\n"));
  controller.close();
  await assert.rejects(consumeProviderEventStream(body, () => { throw new Error("consumer failed"); }), /consumer failed/);
});

test("the completion marker closes the reader without consuming later events", async () => {
  const { body, controller } = openStream();
  const seen = [];
  controller.enqueue(encode("data: 1\n\ndata: [DONE]\n\ndata: 2\n\n"));
  controller.close();
  await consumeProviderEventStream(body, (p) => seen.push(p));
  assert.deepEqual(seen, [1]);
});
