const slot = (roomId, hour) => ({
  id: `${roomId}-${hour}`,
  roomId,
  startsAt: `${hour}:00`,
  endsAt: `${Number(hour) + 2}:00`,
});

export function createData() {
  return {
    rooms: [
      { id: 'r1', name: 'Vltava', description: 'Small meeting room with a screen', capacity: 4 },
      { id: 'r2', name: 'Labe', description: 'Seminar room with a whiteboard', capacity: 12 },
      { id: 'r3', name: 'Morava', description: 'Lecture room with a projector', capacity: 30 },
    ],
    slots: ['r1', 'r2', 'r3'].flatMap((id) => ['10', '12', '14'].map((hour) => slot(id, hour))),
    bookings: [
      {
        id: 'v1',
        ownerId: 'viewer',
        slotId: 'r2-10',
        purpose: 'Study group',
        attendees: 6,
        status: 'confirmed',
        cancelReason: null,
        createdAt: new Date().toISOString(),
      },
    ],
  };
}
