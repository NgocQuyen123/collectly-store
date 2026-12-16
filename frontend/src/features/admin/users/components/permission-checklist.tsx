import { STAFF_PERMISSIONS, type StaffPermission } from "../../shell/admin-permissions";

/** Danh sách quyền dạng checkbox (UC39). */
export function PermissionChecklist({ value, onChange }: { value: StaffPermission[]; onChange: (value: StaffPermission[]) => void }) {
  return (
    <fieldset className="grid gap-1.5 sm:grid-cols-2">
      <legend className="mb-1 text-[13px] font-semibold">Quyền truy cập</legend>
      {STAFF_PERMISSIONS.map((permission) => (
        <label key={permission.value} className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={value.includes(permission.value)}
            onChange={(event) =>
              onChange(event.target.checked ? [...value, permission.value] : value.filter((item) => item !== permission.value))
            }
          />
          {permission.label}
        </label>
      ))}
    </fieldset>
  );
}
