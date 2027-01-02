/*
 * Copyright (c) 2026 BOOTpaths. All Rights Reserved.
 *
 * This software and its source code are the confidential and proprietary property of BOOTpaths. 
 * Unauthorized copying, modifying, cloning, distribution, or downloading of this file, via any medium, 
 * is strictly prohibited without express written permission from BOOTpaths.
 */
import { useState, useEffect } from 'react';
import { 
  X, 
  Calendar, 
  User, 
  Wallet, 
  LogOut, 
  AlertCircle, 
  CheckCircle2, 
  TrendingUp, 
  Clock, 
  ShieldCheck, 
  ChevronDown,
  Info,
  Gift,
  Compass
} from 'lucide-react';
import { db, auth } from '../config/firebase';
import { maskGovtId, maskGovtIdCard, isMasked, isTrekCompleted, computeAgeFromDob, getMaxDobDateString, formatBookingDateTime } from '../utils/trekHelpers';
import { calculateRefundPreview, formatEmiDateDisplay } from '../utils/emiCalculator';
import { collection, query, where, onSnapshot, doc, setDoc } from 'firebase/firestore';

const GOOGLE_SHEETS_WEBHOOK_URL = "https://script.google.com/macros/s/AKfycbznKeKp7ZVY6cKEOoAdmQTedaBA5TcLJo4Yi_oMjAGsUtf8k3ejsVXra95mYT0MBhM/exec";

const HEALTH_ASSESSMENT_OPTIONS = [
  "Fit and prepared for high-altitude trek",
  "Reasonably fit; need basic guidance",
  "Has health concerns to discuss",
  "On regular medication",
  "Have special needs / support required",
  "Other:"
];

const ID_TYPE_OPTIONS = [
  "Aadhaar Card",
  "Passport",
  "Driving Licence",
  "Voter ID"
];

export default function UserDashboard({
  isOpen,
  onClose,
  user,
  handleLogout,
  dashboardTab,
  setDashboardTab,
  expeditionRecords,
  setExpeditionRecords,
  walletBalance,
  walletTransactions,
  onConfirmCancellation,
  onPayNextEmi,
  profileData,
  setProfileData,
  isSavingProfile,
  onSaveProfile
}) {
  const [userBookings, setUserBookings] = useState([]);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [selectedBookingForCancel, setSelectedBookingForCancel] = useState(null);
  const [selectedRefundOption, setSelectedRefundOption] = useState('bonus_credit'); // 'cash' or 'bonus_credit'

  const [isSaving, setIsSaving] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [isSaved, setIsSaved] = useState(false);

  const currentHealth = profileData.healthAssessment || (
    profileData.fitnessLevel && HEALTH_ASSESSMENT_OPTIONS.includes(profileData.fitnessLevel)
      ? profileData.fitnessLevel
      : (profileData.fitnessLevel?.startsWith('Other:') ? 'Other:' : (profileData.fitnessLevel ? 'Other:' : 'Fit and prepared for high-altitude trek'))
  );

  const currentHealthOther = profileData.healthOtherDetails || (
    profileData.fitnessLevel?.startsWith('Other:')
      ? profileData.fitnessLevel.replace(/^Other:\s*/, '')
      : (!HEALTH_ASSESSMENT_OPTIONS.includes(profileData.fitnessLevel || '') ? (profileData.fitnessLevel || '') : '')
  );

  let currentIdType = profileData.idType;
  let currentIdNumber = profileData.idNumber !== undefined ? profileData.idNumber : profileData.govtId;
  if (!currentIdType || currentIdNumber === undefined) {
    const rawCard = profileData.idCardNumber || profileData.govtId || '';
    let found = false;
    for (const t of ID_TYPE_OPTIONS) {
      if (rawCard.toLowerCase().startsWith(t.toLowerCase() + ':')) {
        currentIdType = t;
        currentIdNumber = rawCard.slice(t.length + 1).trim();
        found = true;
        break;
      }
    }
    if (!found) {
      currentIdType = currentIdType || 'Aadhaar Card';
      currentIdNumber = currentIdNumber !== undefined ? currentIdNumber : rawCard;
    }
  }

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    const activeUid = auth.currentUser?.uid || user?.uid;
    if (!activeUid || activeUid.startsWith('guest-')) {
      const authErr = 'Please sign in with a valid account to save your hiker credentials.';
      console.error(authErr);
      setErrorMessage(authErr);
      return;
    }

    setIsSaving(true);
    setSuccessMessage("");
    setErrorMessage("");

    try {
      const dobValue = (profileData.dob || "").trim();
      const computedAge = computeAgeFromDob(dobValue, profileData.age);
      if (!dobValue) {
        throw new Error("Please select your Date of Birth (DOB).");
      }
      if (!computedAge || Number(computedAge) < 10 || Number(computedAge) > 90) {
        throw new Error("Participant must be between 10 and 90 years old based on DOB.");
      }

      const userRef = doc(db, "users", activeUid);

      const selectedHealth = profileData.healthAssessment || currentHealth || "Fit and prepared for high-altitude trek";
      const selectedHealthOther = profileData.healthOtherDetails !== undefined ? profileData.healthOtherDetails : currentHealthOther;
      const resolvedFitness = selectedHealth === "Other:" && selectedHealthOther?.trim()
        ? `Other: ${selectedHealthOther.trim()}`
        : selectedHealth;

      const selectedIdType = profileData.idType || currentIdType || "Aadhaar Card";
      const rawIdInput = (profileData.idNumber !== undefined ? profileData.idNumber : (currentIdNumber || profileData.govtId || profileData.idCardNumber || "")).trim();
      const rawIdNum = rawIdInput.includes(":") ? rawIdInput.slice(rawIdInput.indexOf(":") + 1).trim() : rawIdInput;

      if (!rawIdNum) {
        throw new Error("Please enter your Government ID number.");
      }

      // Strictly mask Aadhaar / Govt ID before saving to Firestore (never store raw 12-digit Aadhaar)
      const maskedIdNum = maskGovtId(selectedIdType, rawIdNum);
      const formattedIdCard = `${selectedIdType}: ${maskedIdNum}`;

      const profileDataToSave = {
        fullName: (profileData.fullName || user?.name || "").trim(),
        email: (profileData.email || user?.email || "").trim(),
        dob: dobValue,
        age: Number(computedAge) || 0,
        gender: profileData.gender || "",
        whatsapp: (profileData.whatsapp || profileData.mobile || "").trim(),
        mobile: (profileData.whatsapp || profileData.mobile || "").trim(),
        hometown: (profileData.hometown || "").trim(),
        dietary: profileData.dietary || "Standard Veg",
        healthAssessment: selectedHealth,
        healthOtherDetails: selectedHealthOther?.trim() || "",
        fitnessLevel: resolvedFitness,
        idType: selectedIdType,
        govtId: maskedIdNum,
        idNumber: maskedIdNum,
        idCardNumber: formattedIdCard,
        emergencyName: (profileData.emergencyName || profileData.emergencyContact || "").trim(),
        emergencyContact: (profileData.emergencyName || profileData.emergencyContact || "").trim(),
        emergencyPhone: (profileData.emergencyPhone || "").trim(),
        isProfileComplete: Boolean(
          (profileData.fullName || user?.name)?.trim() &&
          dobValue &&
          Number(computedAge) >= 10 &&
          profileData.gender &&
          (profileData.whatsapp || profileData.mobile)?.trim() &&
          profileData.hometown?.trim() &&
          profileData.dietary &&
          selectedHealth &&
          (selectedHealth !== "Other:" || selectedHealthOther?.trim()) &&
          maskedIdNum &&
          (profileData.emergencyName || profileData.emergencyContact)?.trim() &&
          profileData.emergencyPhone?.trim()
        ),
        updatedAt: new Date().toISOString()
      };

      // Security Guard: Prevent any local role escalation attempts
      if ('role' in profileDataToSave) {
        delete profileDataToSave.role;
      }

      // 1. Create or merge user document in Firestore (strictly masked PII)
      await setDoc(userRef, {
        ...profileDataToSave,
        profile: profileDataToSave,
        name: profileDataToSave.fullName || user?.name || ""
      }, { merge: true });

      // 2. Cache strictly masked profile in localStorage for instant checkout access
      try {
        localStorage.setItem("bootpaths_hiker_profile", JSON.stringify(profileDataToSave));
        if (!isMasked(rawIdNum)) {
          sessionStorage.setItem("bootpaths_hiker_raw_id", JSON.stringify({
            idType: selectedIdType,
            idNumber: rawIdNum
          }));
        }
      } catch (cacheErr) {
        console.warn("Could not cache profile in browser storage:", cacheErr);
      }

      if (setProfileData) {
        setProfileData(prev => ({ ...prev, ...profileDataToSave }));
      }

      // 3. Visual Feedback immediately after Firestore succeeds
      setSuccessMessage("Hiker Vital Credentials saved successfully!");
      setIsSaved(true);
      setTimeout(() => {
        setIsSaved(false);
      }, 2500);

      // 4. Separate non-blocking Google Sheets webhook POST (carries unmasked Aadhaar only when entered)
      try {
        const unmaskedForSheets = !isMasked(rawIdNum) ? rawIdNum : maskedIdNum;
        const sheetsIdCard = `${selectedIdType}: ${unmaskedForSheets}`;
        await fetch(GOOGLE_SHEETS_WEBHOOK_URL, {
          method: "POST",
          mode: "no-cors",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "HIKER_PROFILE",
            timestamp: new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }),
            userId: activeUid,
            fullName: profileDataToSave.fullName,
            email: profileDataToSave.email,
            dob: dobValue,
            age: Number(computedAge),
            gender: profileDataToSave.gender,
            whatsapp: profileDataToSave.whatsapp,
            hometown: profileDataToSave.hometown,
            dietary: profileDataToSave.dietary,
            healthAssessment: resolvedFitness,
            fitnessLevel: resolvedFitness,
            idType: selectedIdType,
            govtId: unmaskedForSheets,
            idNumber: unmaskedForSheets ? `'${unmaskedForSheets}` : "N/A",
            idCardNumber: sheetsIdCard,
            emergencyName: profileDataToSave.emergencyName,
            emergencyPhone: profileDataToSave.emergencyPhone
          })
        });
      } catch (webhookErr) {
        console.warn("Google Sheets Hiker Registry webhook notice (Firestore save succeeded):", webhookErr);
      }
    } catch (error) {
      console.error("Error updating profile credentials:", error);
      setErrorMessage(error?.message || "Failed to save credentials. Please check your network or try again.");
    } finally {
      setIsSaving(false);
    }
  };

  useEffect(() => {
    if (!isOpen || !auth.currentUser) return;

    const q = query(collection(db, 'bookings'), where('userId', '==', auth.currentUser.uid));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const docs = [];
      snapshot.forEach((doc) => {
        docs.push({ id: doc.id, ...doc.data() });
      });
      // Sort bookings by bookedAt / createdAt / date descending
      const toMs = (rec) => {
        const v = rec?.bookedAt || rec?.createdAt || rec?.date || rec?.batchDate;
        if (!v) return 0;
        if (typeof v?.toMillis === 'function') return v.toMillis();
        if (typeof v?.seconds === 'number') return v.seconds * 1000;
        const ms = new Date(v).getTime();
        return Number.isNaN(ms) ? 0 : ms;
      };
      docs.sort((a, b) => toMs(b) - toMs(a));
      setUserBookings(docs);
    }, (err) => {
      console.warn('User bookings subscription error:', err);
    });

    return () => unsubscribe();
  }, [isOpen, auth.currentUser]);

  if (!isOpen || !user) return null;

  // Calculate live cancellation & refund breakdown via BOOTpaths 5-tier policy engine
  const getCancelDetails = (booking) => {
    if (!booking) return null;
    const rawBatchDate = booking.batchDate || booking.date || booking.selectedDate || '';
    const totalFee = Number(booking.totalAmount ?? booking.totalPrice ?? booking.price ?? 0) || 0;
    const paidAmount = Number(booking.amountPaid ?? booking.price ?? totalFee) || 0;
    return calculateRefundPreview({
      trek: booking,
      trekCategory: booking.trekCategory || booking.category || booking.title,
      totalAmount: totalFee,
      amountPaid: paidAmount,
      batchDate: rawBatchDate,
    });
  };

  const cancelDetails = getCancelDetails(selectedBookingForCancel);

  const handleProcessCancellation = () => {
    if (!selectedBookingForCancel || !cancelDetails) return;
    const targetBooking = selectedBookingForCancel;
    const targetBatchDate = targetBooking.batchDate || targetBooking.date || targetBooking.selectedDate || '';

    if (isTrekCompleted(targetBatchDate)) {
      alert("This expedition date has already passed and can no longer be cancelled.");
      setSelectedBookingForCancel(null);
      return;
    }

    const cancelledAt = new Date().toISOString();

    if (onConfirmCancellation) {
      onConfirmCancellation({
        booking: targetBooking,
        refundOption: selectedRefundOption,
        cancelDetails,
        cancelledAt
      });
    } else {
      // Fallback webhook dispatch when used standalone
      try {
        const rawDest = targetBooking.trekDestination || targetBooking.trekTitle || targetBooking.trekName || targetBooking.title || 'Unassigned_Treks';
        const isTestBk = Boolean(targetBooking.isTestBooking || targetBooking.trekId === 'test-sandbox-trek' || /sandbox booking simulator/i.test(rawDest));
        const trekDest = (isTestBk && !rawDest.startsWith('[TEST]')) ? `[TEST] ${rawDest}` : rawDest;
        fetch(GOOGLE_SHEETS_WEBHOOK_URL, {
          method: "POST",
          mode: "no-cors",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "UPDATE_STATUS",
            bookingId: targetBooking.bookingId || targetBooking.displayId || targetBooking.id,
            trekDestination: trekDest,
            trekTitle: trekDest,
            isTestBooking: isTestBk,
            batchDate: targetBatchDate,
            bookedAt: targetBooking.bookedAt || (typeof targetBooking.createdAt === 'string' ? targetBooking.createdAt : ''),
            newStatus: "CANCELLED",
            status: "CANCELLED",
            cancelledAt,
            cancelledBy: "user"
          })
        }).catch((err) => console.error("Dashboard Cancellation Webhook Notice:", err));
      } catch (err) {
        console.warn("Webhook dispatch notice:", err);
      }
    }
    setSelectedBookingForCancel(null);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/20 p-4 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-4xl h-[85vh] flex flex-col md:flex-row overflow-hidden rounded-3xl border border-[#E7E7E4] bg-[#F8F8F6] backdrop-blur-xl shadow-2xl animate-in zoom-in-95 duration-250">
        
        {/* Close Button */}
        <button 
          onClick={onClose}
          className="absolute top-4 right-4 z-20 h-10 w-10 rounded-full bg-[#FFFFFF] border border-[#E7E7E4] flex items-center justify-center text-[#52524E] hover:text-[#1A1A18] hover:bg-[#F8F8F6] transition-colors focus:outline-none shadow-sm"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Sidebar / Navigation Tabs */}
        <div className="w-full md:w-64 border-b md:border-b-0 md:border-r border-[#E7E7E4] bg-[#FFFFFF] p-6 flex flex-col">
          <div className="flex items-center gap-3 mb-8">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#C1571F]/20 text-[#C1571F] font-outfit text-xl font-bold border border-[#C1571F]/30 shadow-[0_0_15px_rgba(193,87,31,0.2)] shrink-0 overflow-hidden">
              {user.photo ? (
                <img src={user.photo} alt={user.name} className="h-full w-full object-cover" />
              ) : (
                user.initials
              )}
            </div>
            <div className="min-w-0">
              <h3 className="font-outfit text-sm font-bold text-[#1A1A18] truncate">{user.name}</h3>
              <span className="text-[10px] text-[#52524E]/70 uppercase tracking-widest block truncate">{user.email}</span>
            </div>
          </div>

          {/* Navigation Items */}
          <div className="flex flex-row md:flex-col gap-2 overflow-x-auto no-scrollbar pb-4 md:pb-0 whitespace-nowrap">
            <button 
              onClick={() => setDashboardTab('bookings')}
              className={`flex items-center gap-3 rounded-xl px-4 py-3 min-h-[44px] text-xs font-bold uppercase tracking-wider transition-all duration-200 shrink-0 ${
                dashboardTab === 'bookings' 
                  ? 'bg-[#C1571F] text-white shadow-md' 
                  : 'text-[#52524E] hover:bg-[#F8F8F6] hover:text-[#1A1A18]'
              }`}
            >
              <Calendar className="h-4 w-4" />
              Expeditions
            </button>
            <button 
              onClick={() => setDashboardTab('profile')}
              className={`flex items-center gap-3 rounded-xl px-4 py-3 min-h-[44px] text-xs font-bold uppercase tracking-wider transition-all duration-200 shrink-0 ${
                dashboardTab === 'profile' 
                  ? 'bg-[#C1571F] text-white shadow-md' 
                  : 'text-[#52524E] hover:bg-[#F8F8F6] hover:text-[#1A1A18]'
              }`}
            >
              <User className="h-4 w-4" />
              Hiker Profile
            </button>
            <button 
              onClick={() => setDashboardTab('wallet')}
              className={`flex items-center gap-3 rounded-xl px-4 py-3 min-h-[44px] text-xs font-bold uppercase tracking-wider transition-all duration-200 relative shrink-0 ${
                dashboardTab === 'wallet' 
                  ? 'bg-[#C1571F] text-white shadow-md' 
                  : 'text-[#52524E] hover:bg-[#F8F8F6] hover:text-[#1A1A18]'
              }`}
            >
              <Wallet className="h-4 w-4" />
              <span>BOOTPATHS WALLET</span>
              {walletBalance > 0 && (
                <span className="ml-auto inline-flex items-center px-1.5 py-0.5 rounded-full text-[9px] font-bold bg-[#C1571F] text-white">
                  ₹{walletBalance.toLocaleString('en-IN')}
                </span>
              )}
            </button>
          </div>

          <div className="mt-auto hidden md:block pt-6 border-t border-[#E7E7E4]">
            <button 
              onClick={() => { onClose(); handleLogout(); }}
              className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#52524E]/70 hover:text-rose-600 transition-colors focus:outline-none"
            >
              <LogOut className="h-4 w-4" />
              Sign Out Securely
            </button>
          </div>
        </div>

        {/* Main Dashboard Content Area */}
        <div className="flex-1 overflow-y-auto p-6 md:p-8 bg-[#F8F8F6]">
          
          {/* TAB 1: EXPEDITION RECORDS */}
          {dashboardTab === 'bookings' && (
            <div className="animate-in fade-in slide-in-from-right-4 duration-300 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-widest text-[#C1571F]">Passes & History</span>
                  <h2 className="font-outfit text-2xl font-black text-[#1A1A18] tracking-tight">Expedition Records</h2>
                  <p className="text-xs text-[#52524E] mt-0.5">Your confirmed wilderness passes and historical trail records.</p>
                </div>

                {/* Filter Tabs Bar (Horizontally scrollable on narrow screens) */}
                <div className="flex items-center gap-2 overflow-x-auto no-scrollbar whitespace-nowrap pb-1 pt-1">
                  {['ALL', 'CONFIRMED', 'PENDING', 'CANCELLED'].map((tab) => (
                    <button
                      key={tab}
                      onClick={() => setStatusFilter(tab)}
                      className={`px-3.5 py-2 min-h-[44px] rounded-xl text-xs font-bold font-outfit uppercase tracking-wider transition-all whitespace-nowrap flex items-center justify-center cursor-pointer shrink-0 ${
                        statusFilter === tab
                          ? 'bg-[#C1571F] text-white shadow-sm'
                          : 'bg-[#FFFFFF] border border-[#E7E7E4] text-[#52524E] hover:text-[#1A1A18] hover:bg-[#FAF8F5]'
                      }`}
                    >
                      {tab}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-4">
                {(() => {
                  const rawBookings = (userBookings && userBookings.length > 0) ? userBookings : (expeditionRecords || []);
                  const bookingsToDisplay = rawBookings.filter((record) => {
                    if (statusFilter === 'ALL') return true;
                    const statusUpper = (record.status || record.bookingStatus || 'CONFIRMED').toUpperCase();
                    const isCancelled = statusUpper === 'CANCELLED';
                    const rawDate = record.batchDate || record.date || record.selectedDate;
                    const completed = !isCancelled && (statusUpper === 'CONFIRMED' || statusUpper === 'COMPLETED') && isTrekCompleted(rawDate);
                    const isConfirmed = !isCancelled && !completed && (statusUpper === 'CONFIRMED');
                    const isPending = statusUpper === 'PENDING';

                    if (statusFilter === 'CONFIRMED') return isConfirmed || completed;
                    if (statusFilter === 'CANCELLED') return isCancelled;
                    if (statusFilter === 'PENDING') return isPending;
                    return true;
                  });

                  if (bookingsToDisplay.length === 0) {
                    return (
                      <div className="flex flex-col items-center justify-center p-8 py-16 text-center bg-[#FFFFFF] border border-[#E7E7E4] rounded-3xl shadow-sm animate-in fade-in zoom-in-95 duration-200">
                        <Compass className="h-16 w-16 text-[#C1571F] animate-pulse mb-4" />
                        <h3 className="font-outfit text-lg font-black text-[#1A1A18] uppercase tracking-wider">No Expeditions Found</h3>
                        <p className="text-xs text-[#52524E] max-w-sm mt-2">
                          {statusFilter === 'ALL' 
                            ? "You haven't reserved any wilderness passes with this account yet." 
                            : `No expeditions matching "${statusFilter}" status.`}
                        </p>
                        {statusFilter === 'ALL' ? (
                          <button
                            onClick={() => {
                              onClose();
                              setTimeout(() => {
                                const upcoming = document.getElementById('upcoming-treks');
                                if (upcoming) {
                                  upcoming.scrollIntoView({ behavior: 'smooth' });
                                }
                              }, 150);
                            }}
                            className="mt-6 px-6 py-2.5 min-h-[44px] flex items-center justify-center rounded-xl bg-[#C1571F] hover:bg-[#A84310] text-white font-outfit text-xs font-bold uppercase tracking-wider transition-colors shadow-sm cursor-pointer"
                          >
                            Explore Upcoming Treks
                          </button>
                        ) : (
                          <button
                            onClick={() => setStatusFilter('ALL')}
                            className="mt-6 px-6 py-2.5 min-h-[44px] flex items-center justify-center rounded-xl bg-stone-800 hover:bg-stone-900 text-white font-outfit text-xs font-bold uppercase tracking-wider transition-colors shadow-sm cursor-pointer"
                          >
                            Show All Expeditions
                          </button>
                        )}
                      </div>
                    );
                  }

                  return bookingsToDisplay.map((record) => {
                    const statusUpper = (record.status || record.bookingStatus || 'CONFIRMED').toUpperCase();
                    const isCancelled = statusUpper === 'CANCELLED';
                    const rawDate = record.batchDate || record.date || record.selectedDate;
                    const completed = !isCancelled && (statusUpper === 'CONFIRMED' || statusUpper === 'COMPLETED') && isTrekCompleted(rawDate);
                    const totalAmt = Number(record.totalAmount ?? record.totalPrice ?? record.price ?? 0) || 0;
                    const amountPaid = Number(record.amountPaid ?? record.price ?? totalAmt) || 0;
                    const balanceDue = Number(record.balanceDue ?? Math.max(0, totalAmt - amountPaid)) || 0;
                    const emiList = Array.isArray(record.emiSchedule) ? record.emiSchedule : [];
                    const paidEmiCount = emiList.filter((i) => String(i.status || '').toUpperCase() === 'PAID').length;
                    const nextPendingEmi = emiList.find((i) => String(i.status || '').toUpperCase() !== 'PAID') || (balanceDue > 0 ? { installmentNumber: paidEmiCount + 1, amount: balanceDue, dueDate: rawDate } : null);
                    const emiPct = totalAmt > 0 ? Math.min(100, Math.round((amountPaid / totalAmt) * 100)) : 100;

                    return (
                      <div 
                        key={record.id} 
                        className={`flex flex-col p-5 rounded-2xl border transition-all gap-4 ${
                          isCancelled 
                            ? 'border-[#E7E7E4] bg-[#FFFFFF] opacity-75 shadow-sm' 
                            : 'border-[#E7E7E4] bg-[#FFFFFF] hover:border-[#C1571F]/40 shadow-sm'
                        }`}
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="flex flex-col gap-1">
                          <div className="flex flex-wrap items-center gap-2.5">
                            <span className="text-xxs font-mono text-[#52524E] bg-[#F8F8F6] px-2 py-0.5 rounded border border-[#E7E7E4] font-bold">
                              {record.id}
                            </span>
                            {isCancelled ? (
                              <span className="text-xxs font-bold uppercase tracking-widest text-[#8C2B2A]">
                                Cancelled
                              </span>
                            ) : completed ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xxs font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 border border-emerald-200">
                                <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                                Completed
                              </span>
                            ) : (
                              <span className="text-xxs font-bold uppercase tracking-widest flex items-center gap-1.5 text-[#C1571F]">
                                <span className="flex h-2 w-2 rounded-full bg-[#C1571F] animate-pulse"></span>
                                Confirmed
                              </span>
                            )}
                            {record.paymentPlan && record.paymentPlan !== 'FULL' && (
                              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-[#FFF4EC] text-[#C1571F] border border-[#C1571F]/25">
                                {record.paymentPlan}
                              </span>
                            )}
                          </div>
                          <h4 className="font-outfit text-lg font-bold text-[#1A1A18] mt-1">{record.title || record.trekTitle || record.trekName}</h4>
                          <span className="text-xs text-[#52524E] flex items-center gap-2 mt-0.5">
                            <Calendar className="h-3.5 w-3.5 text-[#C1571F]" />
                            {rawDate && !isNaN(new Date(rawDate).getTime())
                              ? new Date(rawDate).toLocaleDateString('en-US', { day: 'numeric', month: 'long', year: 'numeric' })
                              : (rawDate || 'Scheduled Batch')}
                          </span>
                          {(() => {
                            const bookedDisplay = formatBookingDateTime(record.bookedAt || record.createdAt || record.timestamp);
                            const cancelledDisplay = formatBookingDateTime(record.cancelledAt);
                            return (
                              <div className="flex flex-col gap-0.5 mt-1 text-[11px] text-[#718096]">
                                {bookedDisplay && (
                                  <span>
                                    <span className="font-semibold text-[#52524E]">Booked On:</span> {bookedDisplay}
                                  </span>
                                )}
                                {isCancelled && cancelledDisplay && (
                                  <span className="text-[#8C2B2A]">
                                    <span className="font-semibold">Cancelled On:</span> {cancelledDisplay}
                                  </span>
                                )}
                              </div>
                            );
                          })()}
                        </div>

                        <div className="mt-2 sm:mt-0 flex flex-col items-start sm:items-end justify-between border-t sm:border-t-0 border-[#E7E7E4] pt-3 sm:pt-0 gap-2">
                          <div className="text-left sm:text-right">
                            <span className="text-xs text-[#52524E] block">{record.trekkers} Explorer{record.trekkers > 1 ? 's' : ''}</span>
                            <span className="font-outfit text-xl font-black text-[#C1571F]">₹{totalAmt.toLocaleString('en-IN')}</span>
                            {balanceDue > 0 && !isCancelled && (
                              <span className="text-[11px] font-bold text-amber-700 block">
                                Paid ₹{amountPaid.toLocaleString('en-IN')} · Due ₹{balanceDue.toLocaleString('en-IN')}
                              </span>
                            )}
                          </div>

                          {/* ACTION BUTTONS */}
                          <div className="flex flex-wrap items-center gap-2">
                            {!isCancelled && !completed && balanceDue > 0 && nextPendingEmi && onPayNextEmi && (
                              <button
                                type="button"
                                onClick={() => onPayNextEmi(record, nextPendingEmi)}
                                className="rounded-lg bg-[#C1571F] hover:bg-[#A84310] text-white px-3.5 py-2 min-h-[44px] text-xs font-extrabold uppercase tracking-wider transition-all shadow-sm cursor-pointer"
                              >
                                PAY NEXT EMI (₹{Number(nextPendingEmi.amount || 0).toLocaleString('en-IN')})
                              </button>
                            )}

                            {isCancelled ? (
                              <span className="text-[10px] font-bold text-[#8C2B2A] uppercase tracking-wider bg-[#8C2B2A]/10 px-2.5 py-1 rounded-md">
                                Cancelled & Processed
                              </span>
                            ) : completed ? (
                              <span className="inline-block px-3 py-1.5 text-xs font-semibold uppercase tracking-wider text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg select-none">
                                Expedition Completed
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => {
                                  if (isTrekCompleted(rawDate)) {
                                    alert("This expedition date has already passed and can no longer be cancelled.");
                                    return;
                                  }
                                  setSelectedBookingForCancel(record);
                                }}
                                className="border border-[#8C2B2A] text-[#8C2B2A] hover:bg-[#8C2B2A] hover:text-white rounded-lg px-3.5 py-2 min-h-[44px] text-xs font-bold transition-all flex items-center justify-center gap-1 shadow-xs cursor-pointer"
                              >
                                Cancel Booking
                              </button>
                            )}
                          </div>
                        </div>
                        </div>

                        {/* EMI Progress Bar for Active Partial-EMI Bookings */}
                        {!isCancelled && balanceDue > 0 && (
                          <div className="rounded-xl bg-[#FAF8F5] border border-[#C1571F]/20 p-3.5 space-y-2">
                            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                              <span className="font-bold text-[#1A1A18]">
                                {emiList.length > 0
                                  ? `${paidEmiCount} of ${emiList.length} EMIs Paid • ₹${amountPaid.toLocaleString('en-IN')} / ₹${totalAmt.toLocaleString('en-IN')}`
                                  : `Paid ₹${amountPaid.toLocaleString('en-IN')} / ₹${totalAmt.toLocaleString('en-IN')}`}
                              </span>
                              {nextPendingEmi && (
                                <span className="text-[11px] font-bold text-[#C1571F]">
                                  Next due: {formatEmiDateDisplay(nextPendingEmi.dueDate)}
                                </span>
                              )}
                            </div>
                            <div className="w-full h-2 rounded-full bg-[#E7E2DA] overflow-hidden">
                              <div
                                className="h-full bg-[#C1571F] rounded-full transition-all duration-300"
                                style={{ width: `${emiPct}%` }}
                              />
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  });
                })()}
              </div>
            </div>
          )}

          {/* TAB 2: HIKER VITAL PROFILE */}
          {dashboardTab === 'profile' && (
            <div className="animate-in fade-in slide-in-from-right-4 duration-300 space-y-6">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-widest text-[#C1571F]">Safety Credentials</span>
                <h2 className="font-outfit text-2xl font-black text-[#1A1A18] tracking-tight">Hiker Vital Profile</h2>
                <p className="text-xs text-[#52524E] mt-0.5">Manage your wilderness credentials, forest permit details, and emergency protocols.</p>
              </div>

              {/* Clearance Notice */}
              <div className="bg-[#C1571F]/10 border border-[#C1571F]/25 p-4 rounded-2xl text-xs text-[#1A1A18] flex items-start gap-3">
                <ShieldCheck className="h-4 w-4 text-[#C1571F] shrink-0 mt-0.5" />
                <span className="leading-relaxed font-medium">
                  <strong>Forest Clearance Protocol:</strong> Forest department clearance and safety protocols require all details before batch reservation.
                </span>
              </div>

              <form onSubmit={handleSaveProfile} className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  
                  {/* Row 1: Full Name | Email ID */}
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-widest text-[#52524E] mb-1.5">
                      Full Name <span className="text-red-500">*</span>
                    </label>
                    <input 
                      type="text"
                      required
                      value={profileData.fullName ?? user.name ?? ''}
                      onChange={(e) => setProfileData({...profileData, fullName: e.target.value})}
                      className="w-full h-11 px-4 rounded-xl border border-[#E7E7E4] bg-[#FFFFFF] text-xs text-[#1A1A18] placeholder-[#52524E]/50 focus:outline-none focus:border-[#C1571F] transition-all"
                      placeholder="As per Government ID"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-widest text-[#52524E] mb-1.5">
                      Email ID <span className="text-red-500">*</span>
                    </label>
                    <input 
                      type="email"
                      required
                      value={profileData.email || user.email || ''}
                      onChange={(e) => setProfileData({...profileData, email: e.target.value})}
                      className="w-full h-11 px-4 rounded-xl border border-[#E7E7E4] bg-[#FFFFFF] text-xs text-[#1A1A18] placeholder-[#52524E]/50 focus:outline-none focus:border-[#C1571F] transition-all"
                      placeholder="Email for booking passes"
                    />
                  </div>

                  {/* Row 2: DOB (computes Age dynamically) | Gender */}
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="block text-[10px] font-bold uppercase tracking-widest text-[#52524E]">
                        DOB <span className="text-red-500">*</span>
                      </label>
                      {profileData.dob && computeAgeFromDob(profileData.dob) !== '' && (
                        <span className="text-[10px] font-bold text-[#C1571F] bg-[#FFF2EA] px-2 py-0.5 rounded-full">
                          Age: {computeAgeFromDob(profileData.dob)} yrs
                        </span>
                      )}
                    </div>
                    <input 
                      type="date"
                      max={getMaxDobDateString(10)}
                      required
                      value={profileData.dob || ''}
                      onChange={(e) => {
                        const nextDob = e.target.value;
                        const nextAge = computeAgeFromDob(nextDob, profileData.age);
                        setProfileData({...profileData, dob: nextDob, age: nextAge});
                      }}
                      className="w-full h-11 px-4 rounded-xl border border-[#E7E7E4] bg-[#FFFFFF] text-xs text-[#1A1A18] focus:outline-none focus:border-[#C1571F] transition-all"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-widest text-[#52524E] mb-1.5">
                      Gender <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <select 
                        required
                        value={profileData.gender || ''}
                        onChange={(e) => setProfileData({...profileData, gender: e.target.value})}
                        className="w-full h-11 px-4 rounded-xl border border-[#E7E7E4] bg-[#FFFFFF] text-xs text-[#1A1A18] focus:outline-none focus:border-[#C1571F] transition-all appearance-none cursor-pointer"
                      >
                        <option value="" disabled>Select Gender</option>
                        <option value="Male">Male</option>
                        <option value="Female">Female</option>
                        <option value="Non-binary / Other">Non-binary / Other</option>
                      </select>
                      <ChevronDown className="absolute right-4 top-3.5 h-4 w-4 text-[#52524E] pointer-events-none" />
                    </div>
                  </div>

                  {/* Row 3: WhatsApp Number | Hometown / District */}
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-widest text-[#52524E] mb-1.5">
                      WhatsApp Number <span className="text-red-500">*</span>
                    </label>
                    <input 
                      type="tel"
                      required
                      value={profileData.whatsapp || profileData.mobile || ''}
                      onChange={(e) => setProfileData({...profileData, whatsapp: e.target.value, mobile: e.target.value})}
                      className="w-full h-11 px-4 rounded-xl border border-[#E7E7E4] bg-[#FFFFFF] text-xs text-[#1A1A18] placeholder-[#52524E]/50 focus:outline-none focus:border-[#C1571F] transition-all"
                      placeholder="10-digit WhatsApp Number"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-widest text-[#52524E] mb-1.5">
                      Hometown / District <span className="text-red-500">*</span>
                    </label>
                    <input 
                      type="text"
                      required
                      value={profileData.hometown || ''}
                      onChange={(e) => setProfileData({...profileData, hometown: e.target.value})}
                      className="w-full h-11 px-4 rounded-xl border border-[#E7E7E4] bg-[#FFFFFF] text-xs text-[#1A1A18] placeholder-[#52524E]/50 focus:outline-none focus:border-[#C1571F] transition-all"
                      placeholder="e.g. Bangalore, Karnataka"
                    />
                  </div>

                  {/* Row 4: Dietary Option | Fitness Level */}
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-widest text-[#52524E] mb-1.5">
                      Dietary Option <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <select 
                        required
                        value={profileData.dietary || ''}
                        onChange={(e) => setProfileData({...profileData, dietary: e.target.value})}
                        className="w-full h-11 px-4 rounded-xl border border-[#E7E7E4] bg-[#FFFFFF] text-xs text-[#1A1A18] focus:outline-none focus:border-[#C1571F] transition-all appearance-none cursor-pointer"
                      >
                        <option value="" disabled>Select Dietary Preference</option>
                        <option value="Standard Veg">Standard Veg</option>
                        <option value="Non-Veg">Non-Veg</option>
                        <option value="Jain / Pure Veg">Jain / Pure Veg</option>
                        <option value="Vegan">Vegan</option>
                      </select>
                      <ChevronDown className="absolute right-4 top-3.5 h-4 w-4 text-[#52524E] pointer-events-none" />
                    </div>
                  </div>

                  {/* Health Assessment Dropdown & Optional Other Details */}
                  <div className={(profileData.healthAssessment || currentHealth) === 'Other:' ? 'sm:col-span-2' : ''}>
                    <label className="block text-[10px] font-bold uppercase tracking-widest text-[#52524E] mb-1.5">
                      Health Assessment <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <select 
                        required
                        value={profileData.healthAssessment || currentHealth}
                        onChange={(e) => setProfileData({
                          ...profileData, 
                          healthAssessment: e.target.value,
                          fitnessLevel: e.target.value === 'Other:' ? (profileData.healthOtherDetails ? `Other: ${profileData.healthOtherDetails}` : 'Other:') : e.target.value
                        })}
                        className="w-full h-11 px-4 rounded-xl border border-[#E7E7E4] bg-[#FFFFFF] text-xs text-[#1A1A18] focus:outline-none focus:border-[#C1571F] transition-all appearance-none cursor-pointer"
                      >
                        {HEALTH_ASSESSMENT_OPTIONS.map((opt) => (
                          <option key={opt} value={opt}>{opt}</option>
                        ))}
                      </select>
                      <ChevronDown className="absolute right-4 top-3.5 h-4 w-4 text-[#52524E] pointer-events-none" />
                    </div>

                    {(profileData.healthAssessment || currentHealth) === 'Other:' && (
                      <div className="mt-2.5">
                        <input 
                          type="text"
                          required
                          value={profileData.healthOtherDetails !== undefined ? profileData.healthOtherDetails : currentHealthOther}
                          onChange={(e) => setProfileData({
                            ...profileData, 
                            healthOtherDetails: e.target.value,
                            fitnessLevel: `Other: ${e.target.value}`
                          })}
                          className="w-full h-11 px-4 rounded-xl border border-[#E7E7E4] bg-[#FFFFFF] text-xs text-[#1A1A18] placeholder-[#52524E]/50 focus:outline-none focus:border-[#C1571F] transition-all"
                          placeholder="Please specify your health details / condition..."
                        />
                      </div>
                    )}
                  </div>

                  {/* Split Govt ID: ID Type Dropdown + ID Number Field */}
                  <div className="sm:col-span-2">
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="block text-[10px] font-bold uppercase tracking-widest text-[#52524E]">
                        ID Card Number (Govt ID) <span className="text-red-500">*</span>
                      </label>
                      <span className="inline-flex items-center gap-1 text-[10px] text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200 font-semibold">
                        <ShieldCheck className="h-3 w-3 text-emerald-600" />
                        PII Protected
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <div className="sm:col-span-1 relative">
                        <select
                          required
                          value={profileData.idType || currentIdType}
                          onChange={(e) => {
                            const newType = e.target.value;
                            const num = profileData.idNumber !== undefined ? profileData.idNumber : (currentIdNumber || '');
                            setProfileData({
                              ...profileData,
                              idType: newType,
                              idCardNumber: `${newType}: ${num}`
                            });
                          }}
                          className="w-full h-11 px-4 rounded-xl border border-[#E7E7E4] bg-[#FFFFFF] text-xs text-[#1A1A18] focus:outline-none focus:border-[#C1571F] transition-all appearance-none cursor-pointer"
                        >
                          {ID_TYPE_OPTIONS.map((type) => (
                            <option key={type} value={type}>{type}</option>
                          ))}
                        </select>
                        <ChevronDown className="absolute right-4 top-3.5 h-4 w-4 text-[#52524E] pointer-events-none" />
                      </div>
                      <div className="sm:col-span-2">
                        <input 
                          type="text"
                          required
                          value={profileData.idNumber !== undefined ? profileData.idNumber : currentIdNumber}
                          onChange={(e) => {
                            const newNum = e.target.value;
                            const type = profileData.idType || currentIdType || 'Aadhaar Card';
                            setProfileData({
                              ...profileData,
                              idNumber: newNum,
                              idCardNumber: `${type}: ${newNum}`
                            });
                          }}
                          className="w-full h-11 px-4 rounded-xl border border-[#E7E7E4] bg-[#FFFFFF] text-xs text-[#1A1A18] placeholder-[#52524E]/50 focus:outline-none focus:border-[#C1571F] transition-all font-mono"
                          placeholder="Enter Document / Card Number"
                        />
                      </div>
                    </div>
                    {(profileData.idNumber !== undefined ? profileData.idNumber : currentIdNumber) && (
                      <div className="mt-1.5 flex items-center justify-between text-[11px] px-3 py-1 rounded-lg bg-stone-50 border border-stone-200 font-mono text-[#52524E]">
                        <span>Masked Storage Format:</span>
                        <span className="font-bold text-[#1A1A18] tracking-wider">
                          {maskGovtId(profileData.idType || currentIdType, profileData.idNumber !== undefined ? profileData.idNumber : currentIdNumber)}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="sm:col-span-2 flex items-center">
                    <div className="w-full bg-[#FFFFFF] border border-[#E7E7E4] rounded-xl p-3 flex items-center gap-2.5 text-[11px] text-[#52524E]">
                      <Info className="h-4 w-4 text-[#C1571F] shrink-0" />
                      <span>Govt ID is mandatory for state forest department transit permits and base camp manifests.</span>
                    </div>
                  </div>

                  {/* Row 6: Emergency Contact Name | Emergency Contact Number */}
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-widest text-[#52524E] mb-1.5">
                      Emergency Contact Name <span className="text-red-500">*</span>
                    </label>
                    <input 
                      type="text"
                      required
                      value={profileData.emergencyName || profileData.emergencyContact || ''}
                      onChange={(e) => setProfileData({...profileData, emergencyName: e.target.value, emergencyContact: e.target.value})}
                      className="w-full h-11 px-4 rounded-xl border border-[#E7E7E4] bg-[#FFFFFF] text-xs text-[#1A1A18] placeholder-[#52524E]/50 focus:outline-none focus:border-[#C1571F] transition-all"
                      placeholder="Parent, Spouse or Guardian Name"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-widest text-[#52524E] mb-1.5">
                      Emergency Contact Number <span className="text-red-500">*</span>
                    </label>
                    <input 
                      type="tel"
                      required
                      value={profileData.emergencyPhone || ''}
                      onChange={(e) => setProfileData({...profileData, emergencyPhone: e.target.value})}
                      className="w-full h-11 px-4 rounded-xl border border-[#E7E7E4] bg-[#FFFFFF] text-xs text-[#1A1A18] placeholder-[#52524E]/50 focus:outline-none focus:border-[#C1571F] transition-all"
                      placeholder="Emergency 10-digit Phone"
                    />
                  </div>

                </div>

                <div className="pt-3 flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-[#E7E7E4]">
                  <div className="text-[11px] text-[#52524E]">
                    {profileData.isProfileComplete ? (
                      <span className="text-emerald-700 font-bold flex items-center gap-1">
                        <CheckCircle2 className="h-3.5 w-3.5" /> Vital Profile Complete &amp; Verified for Bookings
                      </span>
                    ) : (
                      <span className="text-amber-700 font-bold">
                        ⚠️ Please fill all required fields to enable instant trek bookings.
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
                    <button
                      type="submit"
                      disabled={isSaving}
                      className={`w-full sm:w-auto flex h-11 items-center justify-center gap-2 rounded-xl px-7 text-xs font-bold uppercase tracking-wider text-white transition-all shadow-sm cursor-pointer disabled:opacity-50 ${
                        isSaved 
                          ? 'bg-emerald-600 hover:bg-emerald-700' 
                          : 'bg-[#C1571F] hover:bg-[#A84310]'
                      }`}
                    >
                      {isSaved ? 'SAVED ✓' : isSaving ? 'Synchronizing...' : 'Save Hiker Credentials'}
                    </button>
                  </div>
                </div>

                {successMessage && (
                  <p className="text-xxs font-bold text-emerald-700 text-right">{successMessage}</p>
                )}
                {errorMessage && (
                  <p className="text-xxs font-bold text-red-600 text-right">{errorMessage}</p>
                )}
              </form>
            </div>
          )}

          {/* TAB 3: BOOTPATHS WALLET & CREDITS */}
          {dashboardTab === 'wallet' && (
            <div className="animate-in fade-in slide-in-from-right-4 duration-300 space-y-6">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-widest text-[#C1571F]">Future Trek Credits</span>
                <h2 className="font-outfit text-2xl font-black text-[#1A1A18] tracking-tight">BOOTpaths Wallet</h2>
                <p className="text-xs text-[#52524E] mt-0.5">Manage your bonus cancellation credits and apply them toward future treks during checkout.</p>
              </div>

              {/* Main Balance Display Card */}
              <div className="bg-[#FFFFFF] text-[#1A1A18] border border-[#E7E7E4] p-6 rounded-2xl shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-6 relative overflow-hidden">
                {/* Background ambient glow */}
                <div className="absolute -right-12 -bottom-12 h-40 w-40 rounded-full bg-[#C1571F]/5 blur-2xl pointer-events-none"></div>

                <div className="space-y-2 relative z-10">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-[#52524E]">Active Credit Balance</span>
                    <span className="bg-autumn-maple/10 text-autumn-maple border border-autumn-maple/20 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider flex items-center gap-1">
                      <Gift className="h-3 w-3" />
                      +50% BONUS
                    </span>
                  </div>
                  <div className="font-outfit text-4xl font-black text-[#1A1A18] tracking-tight">
                    ₹{walletBalance.toLocaleString('en-IN')}
                  </div>
                  <p className="text-xs text-[#52524E] flex items-center gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                    Available for future trek bookings across all Western Ghats & Himalayan treks (non-redeemable for cash).
                  </p>
                </div>

                <div className="w-full md:w-auto bg-[#F8F8F6] p-4 rounded-xl border border-[#E7E7E4] space-y-1.5 text-xs relative z-10">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[#52524E]/75">Validity & Transferability</div>
                  <div className="font-bold text-[#C1571F] flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" />
                    12 Months Validity
                  </div>
                  <div className="text-[11px] text-[#52524E]">Not redeemable for cash. Can be used for future treks for self and immediate family.</div>
                </div>
              </div>

              {/* Transaction Ledger */}
              <div className="space-y-3">
                <h3 className="font-outfit text-sm font-bold text-[#1A1A18] uppercase tracking-wider flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-[#C1571F]" />
                  Credit Transaction History
                </h3>

                {walletTransactions.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-[#E7E7E4] bg-[#FFFFFF] p-8 text-center space-y-2 shadow-sm">
                    <Wallet className="h-8 w-8 text-[#52524E]/30 mx-auto" />
                    <h4 className="font-outfit text-sm font-bold text-[#1A1A18]">No Wallet Transactions Yet</h4>
                    <p className="text-xs text-[#52524E] max-w-sm mx-auto">
                      When you cancel a trek booking and choose the Future Trek Credit option, your refund amount + 50% bonus credit will instantly appear here!
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {(walletTransactions || []).map((txn) => (
                      <div 
                        key={txn.id}
                        className="flex flex-col sm:flex-row sm:items-center justify-between p-4 rounded-xl border border-[#E7E7E4] bg-[#FFFFFF] hover:border-[#C1571F]/30 transition-all text-xs shadow-sm"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className={`px-2 py-0.5 rounded text-[9px] font-extrabold uppercase tracking-wider ${
                              txn.type === 'credit' ? 'bg-emerald-500/10 text-emerald-700 border border-emerald-500/20' : 'bg-amber-500/10 text-amber-700 border border-amber-500/20'
                            }`}>
                              {txn.type === 'credit' ? '+ CREDIT' : '- REDEEMED'}
                            </span>
                            <span className="text-[10px] font-mono text-[#52524E]">{txn.id}</span>
                            <span className="text-[10px] text-[#52524E]">• {txn.date}</span>
                          </div>
                          <p className="font-semibold text-[#1A1A18]">{txn.desc}</p>
                          {txn.expiry && txn.expiry !== 'N/A' && (
                            <p className="text-[10px] text-[#C1571F] font-medium">Valid until: {txn.expiry}</p>
                          )}
                        </div>

                        <div className="mt-2 sm:mt-0 font-outfit text-base font-extrabold text-right">
                          <span className={txn.type === 'credit' ? 'text-emerald-700' : 'text-amber-700'}>
                            {txn.type === 'credit' ? '+' : '-'}₹{txn.amount.toLocaleString('en-IN')}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

        </div>
      </div>

      {/* INTERACTIVE CANCELLATION MODAL & POLICY CALCULATOR */}
      {selectedBookingForCancel && cancelDetails && (
        <div className="fixed inset-0 z-60 flex items-center justify-center bg-stone-950/20 p-4 backdrop-blur-md animate-in fade-in duration-200">
          <div className="relative w-full max-w-lg overflow-hidden rounded-3xl border border-[#E7E7E4] bg-[#FFFFFF] shadow-xl p-6 sm:p-8 space-y-6 animate-in zoom-in-95 duration-250 text-[#1A1A18]">
            
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-[#E7E7E4] pb-4">
              <div className="flex items-center gap-2.5 text-[#8C2B2A]">
                <AlertCircle className="h-5 w-5 shrink-0" />
                <h3 className="font-outfit text-lg font-extrabold text-[#1A1A18]">Cancel Expedition Booking</h3>
              </div>
              <button
                onClick={() => setSelectedBookingForCancel(null)}
                className="p-1 rounded-full bg-[#F8F8F6] border border-[#E7E7E4] text-[#52524E] hover:text-[#1A1A18]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Target Booking Info Card & Live Refund Breakdown */}
            <div className="rounded-xl border border-[#E7E7E4] bg-[#F8F8F6] p-4 text-xs space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-[#1A1A18]">{selectedBookingForCancel.title || selectedBookingForCancel.trekName}</span>
                <span className="font-mono text-[10px] bg-[#FFFFFF] border border-[#E7E7E4] px-2 py-0.5 rounded font-bold">{selectedBookingForCancel.id}</span>
              </div>
              <div className="flex items-center justify-between text-[#52524E] text-[11px]">
                <span>Trek Date: {selectedBookingForCancel.batchDate || selectedBookingForCancel.date}</span>
                <span className="font-bold text-[#52524E]">{cancelDetails.categoryLabel}</span>
              </div>
              <div className="pt-2 border-t border-[#E7E7E4] space-y-1 text-[11px]">
                <div className="flex justify-between">
                  <span className="text-[#52524E]">Total Trek Fee:</span>
                  <span className="font-bold text-[#1A1A18]">₹{cancelDetails.totalAmount.toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#52524E]">Total Paid So Far:</span>
                  <span className="font-bold text-emerald-700">₹{cancelDetails.amountPaid.toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#8C2B2A]">Cancellation Charge ({cancelDetails.feePercent}% on Total Fee):</span>
                  <span className="font-bold text-[#8C2B2A]">-₹{cancelDetails.cancellationCharge.toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between pt-1 border-t border-[#E7E7E4] font-extrabold text-xs">
                  <span className="text-[#1A1A18]">Net Cash Refundable:</span>
                  <span className="text-[#C1571F]">₹{cancelDetails.refundableAmount.toLocaleString('en-IN')}</span>
                </div>
              </div>
            </div>

            {/* Policy Tier Calculation Notice */}
            <div className="rounded-xl bg-[#C1571F]/10 border border-[#C1571F]/20 p-3.5 text-xs space-y-1">
              <div className="flex items-center justify-between gap-2 font-bold text-[#C1571F] flex-wrap">
                <span>Policy Slab Applied</span>
                <span className="bg-[#C1571F] text-white px-2 py-0.5 rounded text-[10px] uppercase">{cancelDetails.tierLabel}</span>
              </div>
              <p className="text-[11px] text-[#52524E]">
                Based on your cancellation window ({cancelDetails.daysRemaining} days prior to departure). Charges apply on the total trek fee and are deducted from payments made so far.
              </p>
            </div>

            {/* Dual Refund Options Selection */}
            <div className="space-y-3">
              <label className="block text-[10px] font-bold uppercase tracking-widest text-[#52524E]">Select Refund Option</label>

              {/* Option A: Standard Cash Refund */}
              <div 
                onClick={() => setSelectedRefundOption('cash')}
                className={`p-4 rounded-xl border cursor-pointer transition-all ${
                  selectedRefundOption === 'cash' 
                    ? 'border-[#1A1A18] bg-[#F8F8F6] ring-1 ring-[#1A1A18]' 
                    : 'border-[#E7E7E4] bg-[#FFFFFF] hover:border-[#52524E] shadow-sm'
                }`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2">
                    <input 
                      type="radio" 
                      name="refund_choice" 
                      checked={selectedRefundOption === 'cash'} 
                      onChange={() => setSelectedRefundOption('cash')}
                      className="accent-[#1A1A18]" 
                    />
                    <span className="font-bold text-xs">Option A: Standard Cash Refund</span>
                  </div>
                  <span className="font-outfit font-extrabold text-sm text-[#1A1A18]">
                    ₹{cancelDetails.baseRefundAmount.toLocaleString('en-IN')}
                  </span>
                </div>
                <p className="text-[11px] text-[#52524E] mt-1.5 pl-5">
                  Reimburses {cancelDetails.refundPercentage}% base refund amount back to your original payment method (Bank/UPI) within 5–7 business days.
                </p>
              </div>

              {/* Option B: 50% Bonus Future Trek Credit (DEFAULT HIGHLIGHT) */}
              <div 
                onClick={() => setSelectedRefundOption('bonus_credit')}
                className={`p-4 rounded-xl border cursor-pointer transition-all relative overflow-hidden ${
                  selectedRefundOption === 'bonus_credit' 
                    ? 'border-[#C1571F] bg-[#C1571F]/10 ring-2 ring-[#C1571F]' 
                    : 'border-[#C1571F]/30 bg-[#C1571F]/5 hover:border-[#C1571F]'
                }`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2">
                    <input 
                      type="radio" 
                      name="refund_choice" 
                      checked={selectedRefundOption === 'bonus_credit'} 
                      onChange={() => setSelectedRefundOption('bonus_credit')}
                      className="accent-[#C1571F]" 
                    />
                    <div>
                      <span className="font-extrabold text-xs text-[#C1571F] block">Option B: 50% Bonus BOOTpaths Wallet Credit</span>
                      <span className="bg-[#C1571F] text-white text-[9px] font-extrabold px-2 py-0.5 rounded-full uppercase tracking-wider inline-block mt-0.5">
                        RECOMMENDED +50% BONUS
                      </span>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="font-outfit font-black text-lg text-[#C1571F]">
                      ₹{cancelDetails.bonusCreditAmount.toLocaleString('en-IN')}
                    </span>
                    <span className="text-[10px] block text-emerald-700 font-bold">+₹{cancelDetails.extraBonusValue.toLocaleString('en-IN')} extra credit!</span>
                  </div>
                </div>
                <p className="text-[11px] text-[#52524E] mt-2 pl-5 leading-relaxed">
                  Applies base refund + <strong>50% extra bonus credit</strong> directly to your BOOTpaths Wallet. Can be used for future treks (not redeemable for cash).
                </p>
              </div>
            </div>

            {/* Policy Summary Box */}
            <div className="rounded-xl border border-[#E7E7E4] bg-[#F8F8F6] p-3.5 text-[11px] text-[#52524E] leading-relaxed flex items-start gap-2">
              <Info className="h-4 w-4 text-[#C1571F] shrink-0 mt-0.5" />
              <span>
                Credits remain valid for 12 months from original cancelled trek date ({cancelDetails.formattedExpiry}), are not redeemable for cash, and can be used for future treks for self and immediate family.
              </span>
            </div>

            {/* Action Buttons */}
            <div className="grid grid-cols-2 gap-3 pt-2">
              <button
                onClick={() => setSelectedBookingForCancel(null)}
                className="h-11 rounded-xl border border-[#E7E7E4] text-[#52524E] font-outfit text-xs font-bold uppercase tracking-wider hover:bg-[#F8F8F6] transition-all"
              >
                Keep Booking
              </button>
              <button
                onClick={handleProcessCancellation}
                className="h-11 rounded-xl bg-[#8C2B2A] text-white font-outfit text-xs font-extrabold uppercase tracking-wider hover:bg-[#6e2221] shadow-md transition-all flex items-center justify-center gap-1.5"
              >
                Confirm Cancellation
              </button>
            </div>

          </div>
        </div>
      )}
    </div>
  );
}
