import { useCallback, useEffect, useRef, useState } from "react";
import { fetchRooms, saveRoom } from "../services/roomService";
import { getUserMessage } from "../utils/errorMessages";

export default function useRooms() {
  const [roomDefinitions, setRooms] = useState([]);
  const [roomsLoading, setLoading] = useState(true);
  const [roomsError, setError] = useState(null);
  const [isSavingRoom, setSaving] = useState(false);
  const alive = useRef(true);
  const saving = useRef(false);
  const generation = useRef(0);

  const refreshRooms = useCallback(() => {
    const version = ++generation.current;
    return fetchRooms().then((rooms) => {
      if (alive.current && version === generation.current) {
        setRooms(rooms);
        setError(null);
      }
    }).catch((error) => {
      if (alive.current && version === generation.current) setError(getUserMessage(error));
    }).finally(() => {
      if (alive.current && version === generation.current) setLoading(false);
    });
  }, []);

  useEffect(() => {
    alive.current = true;
    refreshRooms();
    return () => { alive.current = false; generation.current += 1; };
  }, [refreshRooms]);

  const persistRoom = async (id, name, devices) => {
    if (saving.current) return null;
    saving.current = true;
    setSaving(true);
    ++generation.current;
    try {
      const result = await saveRoom(id, name, devices);
      ++generation.current;
      if (alive.current) { setRooms(result.rooms); setError(null); }
      return result.roomId;
    } finally {
      saving.current = false;
      if (alive.current) { setSaving(false); setLoading(false); }
    }
  };

  return { roomDefinitions, roomsLoading, roomsError, isSavingRoom, refreshRooms, persistRoom };
}
