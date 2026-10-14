// แท็บ "คลัง": ไฮไลต์/โน้ต + หะดีษที่เก็บไว้ (bookmark) + โฟลเดอร์ + ทางเข้าบัตรทบทวน · ใช้ FlatList (ลิสต์ยาวไม่ค้าง — audit P1)
import React, { useCallback, useState } from "react";
import { FlatList, Pressable, TextInput, View } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { epochDay, type HighlightRow } from "@hlog/core";
import { Button, Card, Chip, DecoIcon, PageTitle, Screen, Surface, T, TAB_SPACE } from "@/components/ui";
import { HadithCard } from "@/components/hadith/HadithCard";
import { useUserData } from "@/data/UserDataProvider";
import { useTheme } from "@/theme/ThemeProvider";

type Item = { hadithId: number; note: string | null; folderId: string | null };

export default function Library() {
  const ud = useUserData();
  const router = useRouter();
  const { theme } = useTheme();
  const [folder, setFolder] = useState<string | null | undefined>(undefined);   // undefined = ทั้งหมด
  const [folders, setFolders] = useState<Array<{ id: string; name: string }>>([]);
  const [items, setItems] = useState<Item[]>([]);
  const [due, setDue] = useState(0);
  const [hls, setHls] = useState<HighlightRow[]>([]);
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");
  const [editing, setEditing] = useState<number | null>(null);
  const [note, setNote] = useState("");

  const load = useCallback(async () => {
    setFolders(await ud.listFolders());
    setItems((await ud.listBookmarks(folder)).map((b) => ({ hadithId: b.hadithId, note: b.note, folderId: b.folderId })));
    setDue((await ud.dueToday(epochDay(), 99)).length);
    setHls(await ud.listAllHighlights());
  }, [ud, folder]);
  useFocusEffect(useCallback(() => { void load(); }, [load]));

  const header = (
    <View style={{ gap: 16, paddingBottom: 8 }}>
      <PageTitle title="คลัง" subtitle="หะดีษที่เก็บไว้ บัตรทบทวน และโน้ตของคุณ" />
      <Pressable onPress={() => router.push("/cards")} accessibilityRole="button" accessibilityLabel={`ฝึกภาษาด้วยหะดีษ ${due > 0 ? `วันนี้ถึงเวลาทบทวน ${due} ใบ` : "ไม่มีบัตรค้าง"}`}>
        <Surface style={{ padding: 16, flexDirection: "row", alignItems: "center", gap: 14 }}>
          <View style={{ width: 48, height: 48, borderRadius: 14, backgroundColor: theme.accent + "1F", alignItems: "center", justifyContent: "center" }}><DecoIcon name="language" size={24} color={theme.accent} /></View>
          <View style={{ flex: 1 }}><T weight="700">ฝึกภาษาด้วยหะดีษ</T><T size={14} muted>{due > 0 ? `วันนี้ถึงเวลาทบทวน ${due} ใบ` : "ไม่มีบัตรค้าง"}</T></View>
          <DecoIcon name="chevron-forward" size={20} color={theme.textMuted} />
        </Surface>
      </Pressable>

      <Pressable onPress={() => router.push("/reels/saved")} accessibilityRole="button" accessibilityLabel="Reels ของฉัน สไลด์ที่เก็บไว้">
        <Surface style={{ padding: 16, flexDirection: "row", alignItems: "center", gap: 14 }}>
          <View style={{ width: 48, height: 48, borderRadius: 14, backgroundColor: theme.accent + "1F", alignItems: "center", justifyContent: "center" }}><DecoIcon name="albums-outline" size={24} color={theme.accent} /></View>
          <View style={{ flex: 1 }}><T weight="700">Reels ของฉัน</T><T size={14} muted>วลีที่เก็บไว้ พร้อมโน้ตและลายเส้น</T></View>
          <DecoIcon name="chevron-forward" size={20} color={theme.textMuted} />
        </Surface>
      </Pressable>

      {hls.length > 0 && (
        <View style={{ gap: 10 }}>
          <T size={19} weight="700" accessibilityRole="header">ไฮไลต์และโน้ต</T>
          {hls.slice(0, 20).map((x) => (
            <Pressable key={x.id} onPress={() => router.push(`/hadith/${x.hadithId}`)} accessibilityRole="button" accessibilityLabel={`ไฮไลต์ ${x.quote}`}>
              <Surface style={{ padding: 14, gap: 6, flexDirection: "row" }}>
                <Ionicons name="bookmark" size={18} color={theme.ornament ?? theme.accent} style={{ marginTop: 3 }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" />
                <View style={{ flex: 1, gap: 6 }}>
                  <T size={15} weight="600" numberOfLines={3}>{x.quote}</T>
                  {x.note ? <T size={14} muted numberOfLines={3}>โน้ต: {x.note}</T> : null}
                </View>
              </Surface>
            </Pressable>
          ))}
        </View>
      )}

      <T size={19} weight="700" accessibilityRole="header">หะดีษที่เก็บไว้</T>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        <Chip label="ทั้งหมด" selected={folder === undefined} onPress={() => setFolder(undefined)} />
        <Chip label="ไม่มีโฟลเดอร์" selected={folder === null} onPress={() => setFolder(null)} />
        {folders.map((f) => <Chip key={f.id} label={f.name} selected={folder === f.id} onPress={() => setFolder(f.id)} />)}
        <Chip label="+ โฟลเดอร์" selected={false} onPress={() => setAdding(true)} />
      </View>
      {adding && (
        <Card style={{ gap: 8 }}>
          <TextInput value={name} onChangeText={setName} placeholder="ชื่อโฟลเดอร์ เช่น อ่านตอนเศร้า" placeholderTextColor={theme.textMuted} accessibilityLabel="ชื่อโฟลเดอร์"
            style={{ color: theme.text, fontSize: 17, borderBottomWidth: 1, borderColor: theme.line, paddingVertical: 8 }} />
          <View style={{ flexDirection: "row", gap: 8 }}>
            <Button title="สร้าง" variant="primary" disabled={!name.trim()} onPress={async () => { await ud.createFolder(name); setName(""); setAdding(false); await load(); }} />
            <Button title="ยกเลิก" variant="text" onPress={() => setAdding(false)} />
          </View>
        </Card>
      )}
      {typeof folder === "string" && <Button title="ลบโฟลเดอร์นี้ (หะดีษย้ายออกมา ไม่ถูกลบ)" variant="text" onPress={async () => { await ud.deleteFolder(folder); setFolder(undefined); await load(); }} />}
    </View>
  );

  return (
    <Screen>
      <FlatList
        data={items} keyExtractor={(b) => String(b.hadithId)} ListHeaderComponent={header}
        keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: TAB_SPACE, gap: 14 }}
        initialNumToRender={6} windowSize={7} removeClippedSubviews
        ListEmptyComponent={<Card style={{ alignItems: "center", gap: 6 }}><T weight="700">ยังไม่มีหะดีษที่เก็บไว้</T><T muted style={{ textAlign: "center" }}>กดปุ่ม "เก็บไว้" ในหน้าอ่านหะดีษ แล้วจะมาอยู่ที่นี่</T></Card>}
        renderItem={({ item: b }) => (
          <View style={{ gap: 6 }}>
            <HadithCard id={b.hadithId} />
            {editing === b.hadithId ? (
              <Card style={{ gap: 8 }}>
                <TextInput value={note} onChangeText={setNote} multiline placeholder="บันทึกของฉัน" placeholderTextColor={theme.textMuted} accessibilityLabel="บันทึกของฉัน"
                  style={{ color: theme.text, fontSize: 16, minHeight: 60 }} />
                <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
                  <Button title="บันทึก" variant="primary" onPress={async () => { await ud.setNote(b.hadithId, note); setEditing(null); await load(); }} />
                  {folders.map((f) => <Chip key={f.id} label={`ย้ายไป ${f.name}`} selected={b.folderId === f.id} onPress={async () => { await ud.moveBookmark(b.hadithId, f.id); await load(); }} />)}
                  {b.folderId && <Chip label="เอาออกจากโฟลเดอร์" selected={false} onPress={async () => { await ud.moveBookmark(b.hadithId, null); await load(); }} />}
                </View>
              </Card>
            ) : (
              <View style={{ flexDirection: "row", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                {b.note ? <T size={15} style={{ flex: 1 }}>โน้ต: {b.note}</T> : null}
                <Button title={b.note ? "แก้โน้ต" : "เพิ่มโน้ต / ย้ายโฟลเดอร์"} variant="text" onPress={() => { setEditing(b.hadithId); setNote(b.note ?? ""); }} />
                <Button title="เอาออก" variant="text" onPress={async () => { await ud.toggleBookmark(b.hadithId); await load(); }} />
              </View>
            )}
          </View>
        )}
      />
    </Screen>
  );
}
