import React, { useEffect, useRef, useState } from 'react';
import { Briefcase, CheckCircle2, Home, Loader2, MapPin } from 'lucide-react';
import type { Address, AddressType } from '../types';
import { INDIAN_STATES_AND_UTS, normalizeIndianState } from '../data/indianStates';

interface AddressFormProps {
  initialAddress?: Address;
  defaultFullName?: string;
  defaultPhone?: string;
  forceDefaultCheckbox?: boolean;
  submitLabel?: string;
  onCancel?: () => void;
  onSave: (data: Omit<Address, 'id'>) => void;
  compact?: boolean;
}

const MOBILE_REGEX = /^[6-9]\d{9}$/;
const PINCODE_REGEX = /^\d{6}$/;

const ADDRESS_TYPES: { value: AddressType; label: string; icon: React.ReactNode }[] = [
  { value: 'Home', label: 'Home', icon: <Home size={13} /> },
  { value: 'Work', label: 'Work', icon: <Briefcase size={13} /> },
  { value: 'Other', label: 'Other', icon: <MapPin size={13} /> },
];

export const AddressForm: React.FC<AddressFormProps> = ({
  initialAddress,
  defaultFullName = '',
  defaultPhone = '',
  forceDefaultCheckbox = false,
  submitLabel,
  onCancel,
  onSave,
  compact = false,
}) => {
  const [fullName, setFullName] = useState(initialAddress?.fullName ?? defaultFullName);
  const [phone, setPhone] = useState(initialAddress?.phone ?? defaultPhone);
  const [pincode, setPincode] = useState(initialAddress?.pincode ?? '');
  const [line1, setLine1] = useState(initialAddress?.line1 ?? '');
  const [line2, setLine2] = useState(initialAddress?.line2 ?? '');
  const [landmark, setLandmark] = useState(initialAddress?.landmark ?? '');
  const [city, setCity] = useState(initialAddress?.city ?? '');
  const [stateName, setStateName] = useState(initialAddress?.state ?? '');
  const [addressType, setAddressType] = useState<AddressType>(
    initialAddress?.addressType ?? 'Home'
  );
  const [isDefault, setIsDefault] = useState<boolean>(
    initialAddress?.isDefault ?? forceDefaultCheckbox
  );

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pinStatus, setPinStatus] = useState<'idle' | 'loading' | 'found' | 'not-found'>('idle');
  const [pinHint, setPinHint] = useState('');
  const lastLookedUpPinRef = useRef<string>(initialAddress?.pincode ?? '');

  useEffect(() => {
    const clean = pincode.trim();
    if (!PINCODE_REGEX.test(clean)) {
      setPinStatus('idle');
      setPinHint('');
      return;
    }
    if (clean === lastLookedUpPinRef.current) return;

    const controller = new AbortController();
    let active = true;
    setPinStatus('loading');
    setPinHint('Looking up city & state...');

    fetch(`https://api.postalpincode.in/pincode/${clean}`, {
      signal: controller.signal,
    })
      .then((res) => {
        if (!res.ok) throw new Error('API unavailable');
        return res.json() as Promise<
          Array<{
            Status?: string;
            PostOffice?: Array<{ District?: string; Block?: string; State?: string }>;
          }>
        >;
      })
      .then((data) => {
        if (!active) return;
        lastLookedUpPinRef.current = clean;
        const firstEntry = Array.isArray(data) ? data[0] : undefined;
        const office =
          firstEntry?.Status === 'Success' && Array.isArray(firstEntry.PostOffice)
            ? firstEntry.PostOffice[0]
            : undefined;
        if (!office) {
          setPinStatus('not-found');
          setPinHint('Could not auto-detect city/state. Please enter manually.');
          return;
        }
        const detectedCity = office.District?.trim() || office.Block?.trim() || '';
        const detectedState = normalizeIndianState(office.State);
        if (detectedCity) {
          setCity(detectedCity);
          setErrors((prev) => {
            if (!prev.city) return prev;
            const next = { ...prev };
            delete next.city;
            return next;
          });
        }
        if (detectedState) {
          setStateName(detectedState);
          setErrors((prev) => {
            if (!prev.state) return prev;
            const next = { ...prev };
            delete next.state;
            return next;
          });
        }
        setPinStatus('found');
        setPinHint(
          [detectedCity, detectedState].filter(Boolean).join(', ') || 'PIN verified'
        );
      })
      .catch((err) => {
        if (!active || (err instanceof DOMException && err.name === 'AbortError')) return;
        setPinStatus('not-found');
        setPinHint('Auto-fill unavailable right now. Please enter city & state manually.');
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [pincode]);

  const clearError = (field: string) => {
    if (!errors[field]) return;
    setErrors((prev) => {
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: Record<string, string> = {};

    if (!fullName.trim()) {
      nextErrors.fullName = "Please enter the receiver's full name.";
    }
    if (!MOBILE_REGEX.test(phone.trim())) {
      nextErrors.phone = 'Enter a valid 10-digit Indian mobile number starting with 6–9.';
    }
    if (!PINCODE_REGEX.test(pincode.trim())) {
      nextErrors.pincode = 'Enter a valid 6-digit Indian PIN code.';
    }
    if (!line1.trim()) {
      nextErrors.line1 = 'Enter flat, house no., building, or apartment details.';
    }
    if (!line2.trim()) {
      nextErrors.line2 = 'Enter area, street, sector, village, or mohalla.';
    }
    if (!city.trim()) {
      nextErrors.city = 'Enter town, city, or district.';
    }
    if (!stateName.trim()) {
      nextErrors.state = 'Please select a state or union territory.';
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    onSave({
      fullName: fullName.trim(),
      phone: phone.trim(),
      pincode: pincode.trim(),
      line1: line1.trim(),
      line2: line2.trim(),
      landmark: landmark.trim(),
      city: city.trim(),
      state: stateName,
      addressType,
      isDefault,
    });
  };

  const fieldClass = (hasError: boolean) =>
    `w-full px-3 py-2 text-xs sm:text-sm bg-white border rounded-md text-[#0F1111] placeholder-[#6B7280] focus:outline-none focus:ring-2 focus:ring-[#FF9900] ${
      hasError ? 'border-[#CC0C39]' : 'border-[#888C8C]/70'
    }`;

  return (
    <form onSubmit={handleSubmit} noValidate className={compact ? 'space-y-3' : 'space-y-4'}>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {/* Full Name */}
        <div className="sm:col-span-2">
          <label className="block text-xs font-bold text-[#0F1111] mb-1">
            Full Name (Receiver&apos;s Name) *
          </label>
          <input
            type="text"
            value={fullName}
            onChange={(e) => {
              setFullName(e.target.value);
              clearError('fullName');
            }}
            placeholder="First and last name"
            className={fieldClass(Boolean(errors.fullName))}
          />
          {errors.fullName && (
            <p className="mt-1 text-[11px] font-medium text-[#CC0C39]">{errors.fullName}</p>
          )}
        </div>

        {/* Mobile Number */}
        <div>
          <label className="block text-xs font-bold text-[#0F1111] mb-1">
            Mobile Number *
          </label>
          <div className="flex">
            <span className="inline-flex items-center px-2.5 text-xs font-semibold text-[#565959] bg-[#F0F2F2] border border-r-0 border-[#888C8C]/70 rounded-l-md tabular-nums">
              +91
            </span>
            <input
              type="tel"
              inputMode="numeric"
              maxLength={10}
              value={phone}
              onChange={(e) => {
                setPhone(e.target.value.replace(/\D/g, ''));
                clearError('phone');
              }}
              placeholder="10-digit mobile number"
              className={`flex-1 min-w-0 px-3 py-2 text-xs sm:text-sm bg-white border rounded-r-md tabular-nums text-[#0F1111] placeholder-[#6B7280] focus:outline-none focus:ring-2 focus:ring-[#FF9900] ${
                errors.phone ? 'border-[#CC0C39]' : 'border-[#888C8C]/70'
              }`}
            />
          </div>
          {errors.phone && (
            <p className="mt-1 text-[11px] font-medium text-[#CC0C39]">{errors.phone}</p>
          )}
        </div>

        {/* PIN Code */}
        <div>
          <label className="block text-xs font-bold text-[#0F1111] mb-1">
            PIN Code (6 digits) *
          </label>
          <div className="relative">
            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={pincode}
              onChange={(e) => {
                const digits = e.target.value.replace(/\D/g, '');
                setPincode(digits);
                clearError('pincode');
              }}
              placeholder="e.g., 800001"
              className={`${fieldClass(Boolean(errors.pincode))} pr-8 tabular-nums`}
            />
            {pinStatus === 'loading' && (
              <Loader2
                size={15}
                className="animate-spin text-[#FF9900] absolute right-2.5 top-1/2 -translate-y-1/2"
              />
            )}
            {pinStatus === 'found' && (
              <CheckCircle2
                size={15}
                className="text-[#007600] absolute right-2.5 top-1/2 -translate-y-1/2"
              />
            )}
          </div>
          {errors.pincode ? (
            <p className="mt-1 text-[11px] font-medium text-[#CC0C39]">{errors.pincode}</p>
          ) : pinHint ? (
            <p
              className={`mt-1 text-[11px] ${
                pinStatus === 'found' ? 'text-[#007600]' : 'text-[#565959]'
              }`}
            >
              {pinHint}
            </p>
          ) : null}
        </div>

        {/* House No., Flat, Building */}
        <div className="sm:col-span-2">
          <label className="block text-xs font-bold text-[#0F1111] mb-1">
            House No., Flat, Building, Company, Apartment *
          </label>
          <input
            type="text"
            value={line1}
            onChange={(e) => {
              setLine1(e.target.value);
              clearError('line1');
            }}
            placeholder="e.g., House No. 12, Shanti Niketan Apartment"
            className={fieldClass(Boolean(errors.line1))}
          />
          {errors.line1 && (
            <p className="mt-1 text-[11px] font-medium text-[#CC0C39]">{errors.line1}</p>
          )}
        </div>

        {/* Area, Street, Sector, Village, Mohalla */}
        <div className="sm:col-span-2">
          <label className="block text-xs font-bold text-[#0F1111] mb-1">
            Area, Street, Sector, Village, Mohalla *
          </label>
          <input
            type="text"
            value={line2}
            onChange={(e) => {
              setLine2(e.target.value);
              clearError('line2');
            }}
            placeholder="e.g., Boring Road, Near Crossing"
            className={fieldClass(Boolean(errors.line2))}
          />
          {errors.line2 && (
            <p className="mt-1 text-[11px] font-medium text-[#CC0C39]">{errors.line2}</p>
          )}
        </div>

        {/* Landmark (Optional) */}
        <div className="sm:col-span-2">
          <label className="block text-xs font-bold text-[#0F1111] mb-1">
            Landmark <span className="font-normal text-[#565959]">(optional)</span>
          </label>
          <input
            type="text"
            value={landmark}
            onChange={(e) => setLandmark(e.target.value)}
            placeholder="e.g., Near Govt. School / Mandir"
            className={fieldClass(false)}
          />
        </div>

        {/* Town / City / District */}
        <div>
          <label className="block text-xs font-bold text-[#0F1111] mb-1">
            Town / City / District *
          </label>
          <input
            type="text"
            value={city}
            onChange={(e) => {
              setCity(e.target.value);
              clearError('city');
            }}
            placeholder="City or District"
            className={fieldClass(Boolean(errors.city))}
          />
          {errors.city && (
            <p className="mt-1 text-[11px] font-medium text-[#CC0C39]">{errors.city}</p>
          )}
        </div>

        {/* State */}
        <div>
          <label className="block text-xs font-bold text-[#0F1111] mb-1">State *</label>
          <select
            value={stateName}
            onChange={(e) => {
              setStateName(e.target.value);
              clearError('state');
            }}
            className={fieldClass(Boolean(errors.state))}
          >
            <option value="">Select state / UT</option>
            {INDIAN_STATES_AND_UTS.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
          {errors.state && (
            <p className="mt-1 text-[11px] font-medium text-[#CC0C39]">{errors.state}</p>
          )}
        </div>
      </div>

      {/* Address Type Selector */}
      <div>
        <span className="block text-xs font-bold text-[#0F1111] mb-1.5">Address Type</span>
        <div className="flex flex-wrap gap-2">
          {ADDRESS_TYPES.map((opt) => {
            const active = addressType === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => setAddressType(opt.value)}
                aria-pressed={active}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#131921] text-white border-[#131921]'
                    : 'bg-white text-[#0F1111] border-[#D5D9D9] hover:border-[#131921]'
                }`}
              >
                {opt.icon}
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Default Checkbox */}
      <label className="flex items-center gap-2 text-xs text-[#0F1111] cursor-pointer select-none">
        <input
          type="checkbox"
          checked={isDefault}
          onChange={(e) => setIsDefault(e.target.checked)}
          className="w-4 h-4 accent-[#FF9900] rounded"
        />
        <span className="font-medium">Make this my default delivery address</span>
      </label>

      {/* Actions */}
      <div className="flex flex-wrap items-center gap-2.5 pt-2">
        <button
          type="submit"
          className="px-5 py-2.5 rounded-md bg-[#FFD814] hover:bg-[#F7CA00] border border-[#FCD200] text-[#131921] text-xs sm:text-sm font-bold transition-colors cursor-pointer"
        >
          {submitLabel || (initialAddress ? 'Save Changes' : 'Save Address')}
        </button>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2.5 rounded-md border border-[#D5D9D9] bg-white hover:bg-[#F7FAFA] text-[#0F1111] text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
          >
            Cancel
          </button>
        )}
      </div>
    </form>
  );
};
