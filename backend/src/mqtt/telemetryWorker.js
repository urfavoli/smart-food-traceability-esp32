const Device = require('../models/Device');
const Batch = require('../models/Batch');
const Telemetry = require('../models/Telemetry');
const Alert = require('../models/Alert');

async function evaluateBatchThresholds(client, prefix, payload) {
  const { deviceId, zoneId, temperature } = payload;
  const activeBatches = await Batch.find({ status: 'EN_COURS', currentZoneId: zoneId });

  for (const batch of activeBatches) {
    const { minTemp, maxTemp } = batch.thresholds;
    const isHigh = temperature > maxTemp;
    const isLow = temperature < minTemp;

    if (isHigh || isLow) {
      batch.status = 'ANOMALIE';
      await batch.save();

      await Alert.create({
        deviceId,
        zoneId,
        batchCode: batch.batchCode,
        type: isHigh ? 'TEMP_HIGH' : 'TEMP_LOW',
        message: `Seuil critique dépassé pour le lot ${batch.batchCode} (${temperature}°C, plage [${minTemp}°C, ${maxTemp}°C])`,
        value: temperature,
        threshold: isHigh ? maxTemp : minTemp,
      });

      const cmdTopic = `${prefix}/cmd`;
      const cmdPayload = JSON.stringify({
        action: 'SET_ALERT',
        state: true,
        batchCode: batch.batchCode,
        reason: 'TEMP_EXCEEDED',
      });
      client.publish(cmdTopic, cmdPayload, { qos: 1 });
    }
  }
}

function startTelemetryWorker(client) {
  if (!client) return;

  const prefix = process.env.MQTT_PREFIX || 'kit-esp32/08/A/team08';
  const telemetryTopic = `${prefix}/telemetry`;
  const statusTopic = `${prefix}/status`;

  client.on('connect', () => {
    client.subscribe([telemetryTopic, statusTopic], { qos: 1 }, (err) => {
      if (err) {
        console.error('[MQTT] Subscribe error:', err.message);
      } else {
        console.log(`[MQTT] Subscribed to ${telemetryTopic} and ${statusTopic}`);
      }
    });
  });

  client.on('message', async (topic, messageBuffer) => {
    let payload;
    try {
      payload = JSON.parse(messageBuffer.toString());
    } catch {
      return;
    }

    try {
      if (topic === statusTopic) {
        const { deviceId, status } = payload;
        if (!deviceId || !['online', 'offline'].includes(status)) return;

        const device = await Device.findOneAndUpdate(
          { deviceId },
          { status, lastSeen: new Date() },
          { new: true }
        );

        if (status === 'offline' && device) {
          await Alert.create({
            deviceId,
            zoneId: device.zoneId,
            type: 'DEVICE_OFFLINE',
            message: `Capteur ${deviceId} hors ligne (LWT)`,
          });
        }
        return;
      }

      if (topic === telemetryTopic) {
        const { deviceId, zoneId, timestamp, source, temperature, humidity } = payload;
        if (
          !deviceId ||
          !zoneId ||
          typeof temperature !== 'number' ||
          typeof humidity !== 'number'
        ) {
          return;
        }

        const ts = timestamp ? new Date(timestamp * 1000) : new Date();
        const activeBatch = await Batch.findOne({ status: 'EN_COURS', currentZoneId: zoneId }).select('batchCode');

        await Telemetry.create({
          timestamp: ts,
          metadata: {
            deviceId,
            zoneId,
            batchCode: activeBatch ? activeBatch.batchCode : null,
            source: source === 'real' ? 'real' : 'simulated',
          },
          temperature,
          humidity,
        });

        await Device.findOneAndUpdate(
          { deviceId },
          {
            status: 'online',
            lastSeen: new Date(),
            lastSource: source === 'real' ? 'real' : 'simulated',
          }
        );

        await evaluateBatchThresholds(client, prefix, payload);
      }
    } catch (err) {
      console.error('[MQTT] Worker error:', err.message);
    }
  });
}

module.exports = { startTelemetryWorker, evaluateBatchThresholds };
