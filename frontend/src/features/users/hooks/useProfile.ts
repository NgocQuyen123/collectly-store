"use client";

import { useState } from "react";
import { errorText } from "@/lib/api";
import { updateStoredUser } from "@/lib/auth-storage";
import { useApiQuery } from "@/lib/use-api-query";
import { getProfile, updateProfile, uploadAvatar } from "../api";
import { PHONE_PATTERN } from "../types";

type Message = { type: "success" | "error"; text: string } | null;

/** Hồ sơ cá nhân (UC06): sửa tên, số điện thoại, ảnh đại diện. */
export function useProfile() {
  const profile = useApiQuery("profile", getProfile);
  const [message, setMessage] = useState<Message>(null);
  const [saving, setSaving] = useState(false);

  const save = async (name: string, phone: string) => {
    if (name.trim().length < 2) return setMessage({ type: "error", text: "Họ tên tối thiểu 2 ký tự." });
    if (phone.trim() && !PHONE_PATTERN.test(phone.trim()))
      return setMessage({ type: "error", text: "Số điện thoại không hợp lệ." });
    setSaving(true);
    setMessage(null);
    try {
      const updated = await updateProfile({ name: name.trim(), ...(phone.trim() ? { phone: phone.trim() } : {}) });
      profile.setData(updated);
      updateStoredUser({ name: updated.name });
      setMessage({ type: "success", text: "Đã lưu thông tin cá nhân." });
    } catch (cause) {
      setMessage({ type: "error", text: errorText(cause, "Không lưu được hồ sơ.") });
    } finally {
      setSaving(false);
    }
  };

  const changeAvatar = async (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) return setMessage({ type: "error", text: "Vui lòng chọn file ảnh." });
    if (file.size > 2 * 1024 * 1024) return setMessage({ type: "error", text: "Ảnh đại diện tối đa 2MB." });
    setSaving(true);
    setMessage(null);
    try {
      const updated = await uploadAvatar(file);
      profile.setData(updated);
      updateStoredUser({ avatar: updated.avatar });
      setMessage({ type: "success", text: "Đã cập nhật ảnh đại diện." });
    } catch (cause) {
      setMessage({ type: "error", text: errorText(cause) });
    } finally {
      setSaving(false);
    }
  };

  return { profile: profile.data, loadError: profile.error, message, saving, save, changeAvatar };
}
