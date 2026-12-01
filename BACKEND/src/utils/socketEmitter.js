/**
 * Emit consistent real-time updates to all connected clients (software, admin, counter).
 * Broadcasts both generic DASHBOARD_UPDATE and module-scoped DATA_UPDATED events.
 */
const emitLiveUpdate = (req, moduleName, payload = {}) => {
  try {
    const io = req?.app?.get?.('socketio');
    if (!io) return;
    const eventData = {
      module: moduleName,
      timestamp: Date.now(),
      ...payload,
    };
    io.emit('DASHBOARD_UPDATE', eventData);
    io.emit('DATA_UPDATED', eventData);
  } catch (err) {
    console.error('Socket emit error:', err.message);
  }
};

module.exports = { emitLiveUpdate };
