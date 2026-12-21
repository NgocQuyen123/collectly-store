"use client";

import { ErrorMessage, LoadingMessage, SuccessMessage } from "@/components/feedback";
import { formatDate } from "@/lib/format";
import { UserAvatar } from "./components/user-avatar";
import { useProfile } from "./hooks/useProfile";

/** Thông tin cá nhân (UC06). */
export function ProfilePage() {
  const { profile, loadError, message, saving, save, changeAvatar } = useProfile();
  if (loadError) return <ErrorMessage>{loadError}</ErrorMessage>;
  if (!profile) return <LoadingMessage />;
  return (
    <div className="stack">
      <h1>Thông tin cá nhân</h1>
      <div className="row">
        <UserAvatar
          className="account-avatar account-avatar-large"
          name={profile.name}
          src={profile.avatar}
        />
        <label className="button button-secondary button-small">
          Đổi ảnh đại diện
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            hidden
            disabled={saving}
            onChange={(event) => void changeAvatar(event.target.files?.[0])}
          />
        </label>
      </div>
      <form
        className="card card-padded stack"
        key={profile._id + profile.name + (profile.phone ?? "")}
        onSubmit={(event) => {
          event.preventDefault();
          const data = new FormData(event.currentTarget);
          void save(String(data.get("name") ?? ""), String(data.get("phone") ?? ""));
        }}
      >
        <label className="field">
          <span className="field-label">Họ và tên</span>
          <input className="input" name="name" defaultValue={profile.name} maxLength={120} required />
        </label>
        <label className="field">
          <span className="field-label">Email</span>
          <input className="input" value={profile.email ?? ""} disabled readOnly />
          <span className="field-hint">Email dùng để đăng nhập, không thể thay đổi.</span>
        </label>
        <label className="field">
          <span className="field-label">Số điện thoại</span>
          <input className="input" name="phone" inputMode="tel" defaultValue={profile.phone ?? ""} maxLength={13} />
        </label>
        {profile.createdAt && <p className="muted small">Thành viên từ {formatDate(profile.createdAt)}</p>}
        {message?.type === "success" && <SuccessMessage>{message.text}</SuccessMessage>}
        {message?.type === "error" && <ErrorMessage>{message.text}</ErrorMessage>}
        <div>
          <button type="submit" className="button button-primary" disabled={saving}>
            {saving ? "Đang lưu…" : "Lưu thay đổi"}
          </button>
        </div>
      </form>
    </div>
  );
}
