export const consumeProviderEventStream = async (
  body: ReadableStream<Uint8Array>,
  onData: (payload: unknown) => void,
) => {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let line = "";
  let skipLF = false;
  const data: string[] = [];

  const dispatch = () => {
    const text = data.join("\n");
    data.length = 0;
    if (text.trim() === "[DONE]") return true;
    if (!text) return false;
    let payload: unknown;
    try {
      payload = JSON.parse(text);
    } catch {
      return false;
    }
    onData(payload);
    return false;
  };

  const acceptLine = (value: string) => {
    if (!value) return dispatch();
    if (value === "data") data.push("");
    else if (value.startsWith("data:")) data.push(value.slice(5).replace(/^ /, ""));
    return false;
  };

  try {
    while (true) {
      const { done, value } = await reader.read();
      let chunk = decoder.decode(value, { stream: !done });
      if (chunk.length > 0) {
        // A CR is a line ending on its own, including at a chunk boundary.
        const followsCR = skipLF;
        skipLF = chunk.endsWith("\r");
        if (followsCR && chunk.startsWith("\n")) chunk = chunk.slice(1);
        const parts = chunk.split(/\r\n|\r|\n/);
        for (let i = 0; i < parts.length - 1; i++) {
          if (acceptLine(line + parts[i])) return;
          line = "";
        }
        line += parts[parts.length - 1];
      }
      if (done) break;
    }
    // Some providers close after the last data field without a blank line.
    if (line) acceptLine(line);
    dispatch();
  } finally {
    await reader.cancel().catch(() => {});
    reader.releaseLock();
  }
};
