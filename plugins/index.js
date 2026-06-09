const dgram = require("dgram");
const { createSigner } = require("fast-jwt");

module.exports = (app) => {
  let socket = undefined;
  let interval = undefined;

  const plugin = {
    id: "signalk-udp-ack",
    name: "UDP ACK",
    description: "Routinely send pre-configured message over UDP",
    start: (settings, restartPlugin) => {
      app.debug(
        `Sending message '${settings.message}' to ${settings.host}:${settings.port} every ${settings.repeat_seconds} seconds`
      );

      socket = dgram.createSocket("udp4");

      const signSync = settings.jwtSecret
        ? createSigner({
            key: settings.jwtSecret,
            expiresIn: (settings.jwtExpiration ?? 10) * 1000,
            noTimestamp: true,
          })
        : undefined;

      const send = () => {
        const message =
          signSync?.({ sub: settings.message }) ?? settings.message;

        socket.send(message, settings.port, settings.host);
      };

      send();
      interval = setInterval(send, settings.repeat_seconds * 1000);
    },
    stop: () => {
      app.debug("Stopping");
      if (interval) {
        clearInterval(interval);
      }
      if (socket) {
        socket.close();
      }
    },
    schema: () => ({
      type: "object",
      required: ["host", "port", "message", "repeat_seconds"],
      properties: {
        host: {
          type: "string",
          title: "Destination host address",
        },
        port: {
          type: "number",
          title: "Destination host port",
        },
        message: {
          type: "string",
          title: "Subject",
        },
        repeat_seconds: {
          type: "number",
          title: "Repeat interval (in seconds)",
          default: 60,
        },
        jwtSecret: {
          type: "string",
          title: "JSON Web Token secret (optional)",
        },
        jwtExpiration: {
          type: "number",
          title: "JSON Web Token expiration (in seconds)",
          default: 10,
        },
      },
    }),
  };

  return plugin;
};
