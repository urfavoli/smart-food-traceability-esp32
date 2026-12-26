const mqtt = require('mqtt');

let client = null;

function connectMQTT() {
  const brokerUrl = process.env.MQTT_BROKER_URL;
  if (!brokerUrl) {
    console.warn('[MQTT] MQTT_BROKER_URL not set, skipping broker connection');
    return null;
  }

  client = mqtt.connect(brokerUrl, {
    username: process.env.MQTT_USER,
    password: process.env.MQTT_PASS,
    rejectUnauthorized: true,
    reconnectPeriod: 5000,
  });

  client.on('connect', () => {
    console.log('[MQTT] Connected to EMQX Cloud TLS');
  });

  client.on('reconnect', () => {
    console.log('[MQTT] Reconnecting...');
  });

  client.on('offline', () => {
    console.warn('[MQTT] Client offline');
  });

  client.on('close', () => {
    console.log('[MQTT] Connection closed');
  });

  client.on('error', (err) => {
    console.error('[MQTT] Connection error:', err.message);
  });

  return client;
}

function getMQTTClient() {
  return client;
}

module.exports = { connectMQTT, getMQTTClient };
