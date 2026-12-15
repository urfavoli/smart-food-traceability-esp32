const Telemetry = require('../models/Telemetry');

async function getTelemetry(req, res) {
  const { zoneId = 'ZONE-CHAMBRE-FROIDE', from, to, limit = 200 } = req.query;
  const match = { 'metadata.zoneId': zoneId };

  if (from || to) {
    match.timestamp = {};
    if (from) match.timestamp.$gte = new Date(from);
    if (to) match.timestamp.$lte = new Date(to);
  }

  const data = await Telemetry.find(match)
    .sort({ timestamp: -1 })
    .limit(Math.min(Number(limit) || 200, 1000))
    .lean();

  res.json(data.reverse());
}

async function getZoneStats(req, res) {
  const { zoneId = 'ZONE-CHAMBRE-FROIDE', from, to } = req.query;
  const match = { 'metadata.zoneId': zoneId };

  if (from || to) {
    match.timestamp = {};
    if (from) match.timestamp.$gte = new Date(from);
    if (to) match.timestamp.$lte = new Date(to);
  }

  const [summary] = await Telemetry.aggregate([
    { $match: match },
    {
      $group: {
        _id: '$metadata.zoneId',
        minTemp: { $min: '$temperature' },
        maxTemp: { $max: '$temperature' },
        avgTemp: { $avg: '$temperature' },
        avgHumidity: { $avg: '$humidity' },
        count: { $sum: 1 },
        outOfRangeCount: {
          $sum: {
            $cond: [{ $or: [{ $gt: ['$temperature', 6] }, { $lt: ['$temperature', 0] }] }, 1, 0],
          },
        },
      },
    },
  ]);

  const distribution = await Telemetry.aggregate([
    { $match: match },
    {
      $bucket: {
        groupBy: '$temperature',
        boundaries: [-10, 0, 4, 8, 15, 50],
        default: 'Autre',
        output: { count: { $sum: 1 } },
      },
    },
  ]);

  res.json({
    zoneId,
    summary: summary || { minTemp: 0, maxTemp: 0, avgTemp: 0, avgHumidity: 0, count: 0, outOfRangeCount: 0 },
    distribution,
  });
}

module.exports = { getTelemetry, getZoneStats };
