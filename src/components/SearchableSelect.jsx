import React, { useState, useRef, useEffect, useMemo } from 'react'

function extractOptionsFromChildren(children) {
  const list = []
  React.Children.forEach(children, (child) => {
    if (!child) return
    if (Array.isArray(child)) {
      list.push(...extractOptionsFromChildren(child))
      return
    }
    if (React.isValidElement(child) && child.type === 'option') {
      const val = child.props.value !== undefined ? String(child.props.value) : String(child.props.children ?? '')
      const label = React.Children.toArray(child.props.children).join('')
      list.push({ value: val, label, disabled: !!child.props.disabled })
    }
  })
  return list
}

/**
 * Drop-in searchable replacement for <select>.
 * Supports <option> children or an `options` prop, step-by-step live typing filter,
 * keyboard navigation, `required`, `disabled`, and `onChange({ target: { value } })`.
 */
export default function SearchableSelect({
  value = '',
  onChange,
  children,
  options: optionsProp,
  placeholder = 'Select',
  required = false,
  disabled = false,
  className = '',
  style = {},
  id,
  name,
}) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [highlightIdx, setHighlightIdx] = useState(0)
  const containerRef = useRef(null)
  const searchInputRef = useRef(null)

  const parsedOptions = useMemo(() => {
    if (Array.isArray(optionsProp)) {
      return optionsProp.map((opt) =>
        typeof opt === 'object'
          ? { value: String(opt.value ?? ''), label: String(opt.label ?? opt.value ?? ''), disabled: !!opt.disabled }
          : { value: String(opt), label: String(opt), disabled: false }
      )
    }
    return extractOptionsFromChildren(children)
  }, [children, optionsProp])

  const selectedOption = useMemo(
    () => parsedOptions.find((o) => o.value === String(value ?? '')),
    [parsedOptions, value]
  )

  const filteredOptions = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return parsedOptions
    const starts = []
    const contains = []
    for (const opt of parsedOptions) {
      if (opt.value === '') continue
      const lbl = opt.label.toLowerCase()
      if (lbl.startsWith(q)) starts.push(opt)
      else if (lbl.includes(q)) contains.push(opt)
    }
    return [...starts, ...contains]
  }, [parsedOptions, query])

  useEffect(() => {
    const handleOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false)
        setQuery('')
      }
    }
    document.addEventListener('mousedown', handleOutside)
    return () => document.removeEventListener('mousedown', handleOutside)
  }, [])

  useEffect(() => {
    if (open) {
      setHighlightIdx(0)
      setTimeout(() => searchInputRef.current?.focus(), 0)
    }
  }, [open])

  const selectValue = (nextVal) => {
    if (onChange) {
      onChange({ target: { value: nextVal, name } })
    }
    setOpen(false)
    setQuery('')
  }

  const handleKeyDown = (e) => {
    if (!open) {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown') {
        e.preventDefault()
        if (!disabled) setOpen(true)
      }
      return
    }
    if (e.key === 'Escape') {
      e.preventDefault()
      setOpen(false)
      setQuery('')
    } else if (e.key === 'ArrowDown') {
      e.preventDefault()
      setHighlightIdx((i) => Math.min(filteredOptions.length - 1, i + 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setHighlightIdx((i) => Math.max(0, i - 1))
    } else if (e.key === 'Enter') {
      e.preventDefault()
      const opt = filteredOptions[highlightIdx]
      if (opt && !opt.disabled) {
        selectValue(opt.value)
      }
    }
  }

  const displayLabel = selectedOption
    ? selectedOption.label
    : (parsedOptions.find((o) => o.value === '')?.label || placeholder)

  const isPlaceholder = !selectedOption || selectedOption.value === ''

  return (
    <div ref={containerRef} className="relative w-full" style={{ minWidth: style?.minWidth }}>
      {/* Hidden input to preserve native HTML5 required validation */}
      {required && (
        <input
          type="text"
          tabIndex={-1}
          aria-hidden="true"
          required
          value={value ?? ''}
          onChange={() => {}}
          style={{
            position: 'absolute',
            opacity: 0,
            height: 0,
            width: '100%',
            pointerEvents: 'none',
            bottom: 0,
            left: 0,
          }}
        />
      )}

      <button
        id={id}
        type="button"
        disabled={disabled}
        onClick={() => !disabled && setOpen((v) => !v)}
        onKeyDown={handleKeyDown}
        style={style}
        className={`flex items-center justify-between gap-2 text-left w-full ${className} ${
          disabled ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'
        }`}
      >
        <span className={`truncate ${isPlaceholder ? 'text-slate-400' : 'text-slate-800'}`}>
          {displayLabel}
        </span>
        <span className="flex items-center gap-1 shrink-0">
          {!isPlaceholder && !disabled && !required && (
            <span
              role="button"
              tabIndex={-1}
              onClick={(e) => {
                e.stopPropagation()
                selectValue('')
              }}
              className="text-slate-400 hover:text-slate-700 px-1 text-xs font-bold"
              title="Clear selection"
            >
              ×
            </span>
          )}
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="currentColor"
            className={`text-slate-400 transition-transform ${open ? 'rotate-180' : ''}`}
          >
            <path d="M7 10l5 5 5-5z" />
          </svg>
        </span>
      </button>

      {open && (
        <div
          className="absolute left-0 right-0 z-50 mt-1 bg-white border border-slate-200 rounded-lg shadow-xl overflow-hidden"
          style={{ minWidth: '200px' }}
        >
          <div className="p-2 border-b border-slate-100 bg-slate-50">
            <input
              ref={searchInputRef}
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value)
                setHighlightIdx(0)
              }}
              onKeyDown={handleKeyDown}
              placeholder="Type to search..."
              className="w-full border border-slate-300 rounded-md px-2.5 py-1.5 text-xs bg-white focus:outline-none focus:border-blue-600"
            />
          </div>
          <div className="max-h-56 overflow-y-auto py-1">
            {filteredOptions.length === 0 ? (
              <div className="px-3 py-2 text-xs text-slate-400 text-center">
                No matching options
              </div>
            ) : (
              filteredOptions.map((opt, idx) => {
                const isSelected = opt.value === String(value ?? '')
                const isHighlighted = idx === highlightIdx
                return (
                  <button
                    key={`${opt.value}-${idx}`}
                    type="button"
                    disabled={opt.disabled}
                    onMouseEnter={() => setHighlightIdx(idx)}
                    onClick={() => !opt.disabled && selectValue(opt.value)}
                    className={`w-full text-left px-3 py-1.5 text-sm transition-colors flex items-center justify-between ${
                      isSelected
                        ? 'bg-blue-50 text-blue-800 font-medium'
                        : isHighlighted
                        ? 'bg-slate-100 text-slate-900'
                        : 'text-slate-700 hover:bg-slate-50'
                    } ${opt.disabled ? 'opacity-40 cursor-not-allowed' : ''}`}
                  >
                    <span className="truncate">{opt.label}</span>
                    {isSelected && (
                      <span className="text-blue-600 text-xs font-bold ml-2">✓</span>
                    )}
                  </button>
                )
              })
            )}
          </div>
        </div>
      )}
    </div>
  )
}
