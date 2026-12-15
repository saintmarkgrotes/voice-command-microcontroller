import { useEffect, useRef, useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, TextInput, View } from "react-native";

import ControlButton from "../components/ControlButton";
import IconButton from "../components/IconButton";
import Screen from "../components/Screen";
import Text from "../components/Text";
import { useAuth } from "../context/AuthContext";
import { useDevicesContext } from "../context/DevicesContext";
import { getUserMessage } from "../utils/errorMessages";

export default function EditRoomScreen({ navigation, route }) {
  const { roomDefinitions, devices, persistRoom, isSavingRoom, roomsLoading, roomsError } = useDevicesContext();
  const { canControl } = useAuth();
  const roomId = route.params?.roomId;
  const room = roomDefinitions.find((item) => item.id === roomId);
  const [name, setName] = useState(room?.name || "");
  const [selected, setSelected] = useState(room?.devices || []);
  const [error, setError] = useState(null);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);
  const unavailable = !canControl || roomsLoading || Boolean(roomsError) || Boolean(roomId && !room);

  const save = async () => {
    if (unavailable || isSavingRoom) return;
    setError(null);
    try {
      const savedId = await persistRoom(roomId, name, selected);
      if (savedId && mounted.current) {
        if (roomId) navigation.goBack();
        else navigation.replace("Room", { roomId: savedId });
      }
    } catch (failure) {
      if (mounted.current) setError(["INVALID_REQUEST", "ROOM_NAME_TAKEN", "ROOM_LIMIT"].includes(failure.code)
        ? failure.message : getUserMessage(failure));
    }
  };

  return (
    <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <Screen scroll bottomSpace={false}>
        <IconButton icon="back" label="Back" onPress={() => navigation.goBack()} />
        <Text accessibilityRole="header" className="mt-4 text-[26px] font-extrabold text-cream">{roomId ? "Manage room" : "Add room"}</Text>
        <Text className="mt-5 text-muted">Room name</Text>
        <TextInput accessibilityLabel="Room name" value={name} onChangeText={setName} editable={!unavailable && !isSavingRoom} className="mt-2 rounded-2xl bg-raised px-4 py-3 text-base text-cream" />
        <Text className="mt-5 font-bold text-cream">Choose devices</Text>
        <Text className="mt-2 text-sm text-muted">Devices can belong to multiple rooms. Uncheck a device to remove it only from this room. Its on/off state is shared across all rooms.</Text>
        {devices.map((device) => {
          const checked = selected.includes(device.id);
          const owners = roomDefinitions.filter((item) => item.devices.includes(device.id));
          return (
            <Pressable key={device.id} accessibilityRole="checkbox" accessibilityLabel={device.name} accessibilityState={{ checked, disabled: unavailable || isSavingRoom }} disabled={unavailable || isSavingRoom}
              onPress={() => setSelected((previous) => checked ? previous.filter((id) => id !== device.id) : [...previous, device.id])}
              className={`mt-3 rounded-2xl border p-4 ${checked ? "border-accent bg-raised" : "border-line bg-surface"}`}>
              <Text className="font-bold text-cream">{checked ? "✓ " : ""}{device.name}</Text>
              <Text className="mt-1 text-sm text-muted">{owners.length ? `Currently in ${owners.map((owner) => owner.name).join(", ")}` : "Not assigned to a room"}</Text>
            </Pressable>
          );
        })}
        {unavailable ? <Text className="mt-4 text-accent">{!canControl ? "Only admins can manage rooms." : "Rooms are unavailable. Go back and refresh to try again."}</Text> : null}
        {error ? <Text accessibilityRole="alert" className="mt-4 text-rose-300">{error}</Text> : null}
        <View className="mt-5"><ControlButton label="Save room" loading={isSavingRoom} disabled={unavailable} onPress={save} /></View>
      </Screen>
    </KeyboardAvoidingView>
  );
}
