import SearchableSelect from './SearchableSelect'
export function FormInput({ label, required, type = 'text', value, onChange, placeholder }) {
  return (
    <div className="flex flex-col gap-1">
      {label && (
        <label className="text-sm text-gray-500">
          {label}{required && <span className="text-red-500 ml-0.5">*</span>}
        </label>
      )}
      <input
        type={type}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        className="border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-600 bg-white"
      />
    </div>
  )
}

export function FormSelect({ label, required, value, onChange, options = [], placeholder = 'Select' }) {
  return (
    <div className="flex flex-col gap-1">
      {label && (
        <label className="text-sm text-gray-500">
          {label}{required && <span className="text-red-500 ml-0.5">*</span>}
        </label>
      )}
      <SearchableSelect
        value={value}
        onChange={onChange}
        className="border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:border-blue-600"
      >
        <option value="">{placeholder}</option>
        {options.map(opt => (
          <option key={opt.value || opt} value={opt.value || opt}>{opt.label || opt}</option>
        ))}
      </SearchableSelect>
    </div>
  )
}

export function FormTextarea({ label, required, value, onChange, rows = 3, maxLength }) {
  return (
    <div className="flex flex-col gap-1">
      {label && (
        <label className="text-sm text-gray-500">
          {label}{required && <span className="text-red-500 ml-0.5">*</span>}
        </label>
      )}
      <textarea
        value={value}
        onChange={onChange}
        rows={rows}
        maxLength={maxLength}
        className="border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-600 bg-white resize-none"
      />
    </div>
  )
}
