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
      console.log(`[MQTT CMD] Published alert to ${cmdTopic}:`, cmdPayload);
    }
  }
}

function parseFiniteNumber(value) {
  if (value === null || value === undefined || typeof value === 'boolean') return null;
  if (typeof value === 'string' && value.trim() === '') return null;
  const num = Number(value);
  return Number.isFinite(num) ? num : null;
}

function parseTimestamp(timestamp) {
  if (!timestamp) return new Date();
  if (typeof timestamp === 'number') {
    // Handle both Unix seconds and milliseconds safely
    const ms = timestamp > 1e12 ? timestamp : timestamp * 1000;
    const d = new Date(ms);
    return Number.isNaN(d.getTime()) ? new Date() : d;
  }
  const d = new Date(timestamp);
  return Number.isNaN(d.getTime()) ? new Date() : d;
}

function startTelemetryWorker(client) {
  if (!client) return;

  const prefix = process.env.MQTT_PREFIX || 'kit-esp32/08/A/team08';
  const telemetryTopic = `${prefix}/telemetry`;
  const statusTopic = `${prefix}/status`;

  client.on('connect', () => {
    client.subscribe([telemetryTopic, statusTopic], { qos: 1 }, (err, granted) => {
      if (err) {
        console.error('[MQTT] Subscribe error:', err.message);
        return;
      }
      console.log(`[MQTT] Subscribed to ${telemetryTopic} and ${statusTopic}`, granted);
      if (Array.isArray(granted)) {
        const denied = granted.filter((g) => g.qos === 128);
        if (denied.length > 0) {
          console.warn(
            '[MQTT WARN] Subscription rejected by broker ACL (qos=128):',
            denied.map((d) => d.topic).join(', ')
          );
        }
      }
    });
  });

  client.on('message', async (topic, messageBuffer) => {
    const raw = messageBuffer.toString();
    console.log('[MQTT RX]', topic, raw);

    let payload;
    try {
      payload = JSON.parse(raw);
    } catch (err) {
      console.warn('[MQTT DROP] Invalid JSON:', err.message);
      return;
    }

    try {
      if (topic === statusTopic) {
        const { deviceId, status } = payload;
        if (!deviceId || !['online', 'offline'].includes(status)) {
          console.warn('[MQTT DROP] Invalid status payload:', payload);
          return;
        }

        const device = await Device.findOneAndUpdate(
          { deviceId },
          { status, lastSeen: new Date() },
          { new: true }
        );

        console.log(`[MQTT OK] Device ${deviceId} status -> ${status}`);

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
        const { deviceId, timestamp } = payload;
        const temperature = parseFiniteNumber(payload.temperature);
        const humidity = parseFiniteNumber(payload.humidity);

        if (!deviceId || temperature === null || humidity === null) {
          console.warn('[MQTT DROP] Missing or invalid telemetry fields:', payload);
          return;
        }

        const fallbackDeviceId = process.env.DEFAULT_DEVICE_ID || null;
        let targetDevice = await Device.findOne({ deviceId });
        if (!targetDevice && fallbackDeviceId) {
          targetDevice = await Device.findOne({ deviceId: fallbackDeviceId });
        }

        const zoneId =
          payload.zoneId ||
          (targetDevice && targetDevice.zoneId) ||
          process.env.DEFAULT_ZONE_ID ||
          'ZONE-CHAMBRE-FROIDE';
        const resolvedSource = payload.source === 'simulated' ? 'simulated' : 'real';
        const resolvedDeviceIdForStatus = targetDevice ? targetDevice.deviceId : deviceId;

        const ts = parseTimestamp(timestamp);
        const activeBatch = await Batch.findOne({ status: 'EN_COURS', currentZoneId: zoneId }).select('batchCode');
        const batchCode = activeBatch ? activeBatch.batchCode : (payload.batchId || null);

        await Telemetry.create({
          timestamp: ts,
          metadata: {
            deviceId,
            zoneId,
            batchCode,
            source: resolvedSource,
          },
          temperature,
          humidity,
        });

        await Device.findOneAndUpdate(
          { deviceId: resolvedDeviceIdForStatus },
          {
            status: 'online',
            lastSeen: new Date(),
            lastSource: resolvedSource,
          }
        );

        console.log(
          `[MQTT OK] Saved ${deviceId} (${zoneId}) batch=${batchCode || 'none'} T=${temperature}°C H=${humidity}% src=${resolvedSource} ts=${ts.toISOString()}`
        );

        await evaluateBatchThresholds(client, prefix, {
          ...payload,
          zoneId,
          temperature,
          humidity,
        });
      }
    } catch (err) {
      console.error('[MQTT] Worker error:', err.message);
    }
  });
}

module.exports = { startTelemetryWorker, evaluateBatchThresholds, parseFiniteNumber };
