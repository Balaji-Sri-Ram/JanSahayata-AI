const clients = new Set();

function sendSse(res, eventName, data) {
  try {
    res.write(`event: ${eventName}\n`);
    res.write(`data: ${JSON.stringify(data)}\n\n`);
  } catch {
    // Ignore broken pipe; close handler will clean up
  }
}

export function registerRealtimeClient(user, req, res) {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  if (typeof res.flushHeaders === 'function') {
    res.flushHeaders();
  }

  const clientEntry = {
    res,
    userId: String(user._id),
    email: String(user.email || '').toLowerCase(),
    role: user.role,
    departmentId: user.department?.id || ''
  };
  clients.add(clientEntry);

  sendSse(res, 'connected', {
    status: 'connected',
    userId: clientEntry.userId,
    role: clientEntry.role,
    timestamp: new Date().toISOString()
  });

  const heartbeat = setInterval(() => {
    try {
      res.write(': heartbeat\n\n');
    } catch {
      clearInterval(heartbeat);
    }
  }, 25000);

  req.on('close', () => {
    clearInterval(heartbeat);
    clients.delete(clientEntry);
  });
}

export function emitComplaintEvent({
  type = 'complaint_updated',
  complaint,
  title = 'Grievance Update',
  message = '',
  notifyCitizen = true,
  notifyStaff = true,
  notifyAdmins = true
} = {}) {
  if (!complaint || clients.size === 0) return;

  const citizenId = complaint.citizenId ? String(complaint.citizenId) : '';
  const citizenEmail = String(complaint.citizenDetails?.email || '').toLowerCase();
  const deptId = complaint.department?.id || '';

  const payload = {
    type,
    complaintId: complaint.complaintId,
    status: complaint.status,
    departmentId: deptId,
    departmentName: complaint.department?.name || '',
    title,
    message,
    timestamp: new Date().toISOString()
  };

  for (const client of clients) {
    let shouldSend = false;

    if (notifyAdmins && client.role === 'SUPER_ADMIN') {
      shouldSend = true;
    } else if (notifyStaff && client.role === 'EMPLOYEE' && deptId && client.departmentId === deptId) {
      shouldSend = true;
    } else if (
      notifyCitizen &&
      client.role === 'CITIZEN' &&
      ((citizenId && client.userId === citizenId) || (citizenEmail && client.email === citizenEmail))
    ) {
      shouldSend = true;
    }

    if (shouldSend) {
      sendSse(client.res, 'grievance_event', payload);
    }
  }
}

export function getConnectedClientCount() {
  return clients.size;
}
