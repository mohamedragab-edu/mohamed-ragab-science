const STORAGE_KEY = "mohamed_ragab_platform_v1";
let platformData = loadPlatformData();
let currentAdminUser = null;
let selectedCourseFilter = "all";
let selectedArticleFilter = "all";

function loadPlatformData() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) return JSON.parse(saved);
  } catch (e) {
    console.warn("تعذر قراءة التخزين المحلي:", e);
  }
  return JSON.parse(JSON.stringify(DEFAULT_PLATFORM_DATA));
}

function savePlatformData() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(platformData));
  } catch (e) {
    console.warn("تعذر الحفظ المحلي:", e);
  }
  renderAll();
  initAdminAccessByUrl();
}

// 1. القائمة الجانبية والتنقل
function toggleSidebar(forceState) {
  const sidebar = document.getElementById("sidebar");
  const overlay = document.getElementById("sidebarOverlay");
  if (!sidebar || !overlay) return;
  const shouldOpen = typeof forceState === "boolean" ? forceState : !sidebar.classList.contains("active");
  sidebar.classList.toggle("active", shouldOpen);
  overlay.classList.toggle("active", shouldOpen);
}

function navigateTo(sectionId) {
  toggleSidebar(false);
  const target = document.getElementById(sectionId);
  if (target) {
    target.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  document.querySelectorAll(".sidebar-link").forEach(link => {
    link.classList.toggle("active", link.getAttribute("data-target") === sectionId);
  });
}

// 2. عرض بيانات المعلم
function renderTeacherProfile() {
  const t = platformData.teacher;
  const avatarEl = document.getElementById("teacherAvatarImg");
  if (avatarEl) avatarEl.src = t.avatarUrl;
  if (document.getElementById("teacherNameDisplay")) document.getElementById("teacherNameDisplay").textContent = t.name;
  if (document.getElementById("teacherTitleDisplay")) document.getElementById("teacherTitleDisplay").textContent = t.title;
  if (document.getElementById("teacherBioDisplay")) document.getElementById("teacherBioDisplay").textContent = t.bio;
  if (document.getElementById("teacherSpecialtiesDisplay")) document.getElementById("teacherSpecialtiesDisplay").textContent = t.specialties;
  if (document.getElementById("teacherPhilosophyDisplay")) document.getElementById("teacherPhilosophyDisplay").textContent = t.philosophy;
  if (document.getElementById("teacherAchievementsBox")) document.getElementById("teacherAchievementsBox").textContent = t.achievementsPlaceholder;
  if (document.getElementById("teacherWorksBox")) document.getElementById("teacherWorksBox").textContent = t.worksPlaceholder;
  if (document.getElementById("waNumberText")) document.getElementById("waNumberText").textContent = t.whatsappDisplay;
  if (document.getElementById("phoneNumberText")) document.getElementById("phoneNumberText").textContent = t.phoneDisplay;
  if (document.getElementById("emailText")) document.getElementById("emailText").textContent = t.email;

  const waMessage = encodeURIComponent("السلام عليكم أ. محمد، أرغب في الاستفسار أو حجز حصة (أونلاين أو حضوري).");
  const waUrl = `https://wa.me/${t.whatsapp}?text=${waMessage}`;
  document.querySelectorAll(".dynamic-wa-link").forEach(el => { el.href = waUrl; });
  document.querySelectorAll(".dynamic-teacheron-link").forEach(el => { el.href = t.teacherOnUrl; });
}

// 3. المكتبة التعليمية والوحدات والدروس
function renderLibrary() {
  const filterWrap = document.getElementById("libraryFilters");
  const container = document.getElementById("libraryContainer");
  if (!filterWrap || !container) return;

  const filters = [{ id: "all", label: "جميع المواد والمراحل" }, ...platformData.courses.map(c => ({ id: c.id, label: c.title }))];
  filterWrap.innerHTML = filters.map(f => `
    <button class="filter-pill ${selectedCourseFilter === f.id ? "active" : ""}" onclick="setCourseFilter('${f.id}')">${f.label}</button>
  `).join("");

  const visibleCourses = selectedCourseFilter === "all"
    ? platformData.courses
    : platformData.courses.filter(c => c.id === selectedCourseFilter);

  container.innerHTML = visibleCourses.map(course => `
    <div class="card" style="margin-bottom:24px;">
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:16px;">
        <div>
          <span class="badge badge-free" style="background:#e0f2fe; color:#0369a1;">${course.stage}</span>
          <h3 style="font-size:21px; color:var(--primary-dark); margin-top:6px;">${course.title}</h3>
        </div>
        <button class="btn btn-primary btn-sm" onclick="selectPackageForBooking('${course.title}')">احجز شرح هذه المادة</button>
      </div>
      ${course.units.map(unit => `
        <div class="unit-box">
          <div class="unit-header">
            <strong>${unit.title}</strong>
            <span style="font-size:12px; color:var(--text-muted);">عدد الدروس: ${unit.lessons.length}</span>
          </div>
          <div class="lesson-list">
            ${unit.lessons.map(lesson => `
              <div class="lesson-item">
                <div style="max-width:650px;">
                  <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                    <strong>${lesson.title}</strong>
                    <span class="badge ${lesson.isFree ? "badge-free" : "badge-paid"}">
                      ${lesson.isFree ? "مجاني بالكامل" : "مدفوع (للمشتركين)"}
                    </span>
                  </div>
                  <p style="font-size:13px; color:var(--text-muted); margin-top:4px;">${lesson.summary}</p>
                  <div style="font-size:12px; color:#64748b; margin-top:6px;">
                    المدة: ${lesson.duration} | التدريبات: ${lesson.quizCount} سؤال | ملف PDF مرفق
                  </div>
                </div>
                <div>
                  ${lesson.isFree
                    ? `<button class="btn btn-dark btn-sm" onclick="openLessonPreview('${course.id}', '${unit.id}', '${lesson.id}')">مشاهدة الدرس مجاناً</button>`
                    : `<button class="btn btn-primary btn-sm" onclick="selectPackageForBooking('${course.title} - ${lesson.title}')">اشترك لفتح الدرس</button>`
                  }
                </div>
              </div>
            `).join("")}
          </div>
        </div>
      `).join("")}
    </div>
  `).join("");
}

function setCourseFilter(id) {
  selectedCourseFilter = id;
  renderLibrary();
}

function openLessonPreview(courseId, unitId, lessonId) {
  const course = platformData.courses.find(c => c.id === courseId);
  const unit = course?.units.find(u => u.id === unitId);
  const lesson = unit?.lessons.find(l => l.id === lessonId);
  if (!lesson) return;

  if (!lesson.isFree) {
    alert("هذا الدرس مخصص للمشتركين. يرجى اختيار باقة اشتراك أو حجز حصة.");
    navigateTo("packages");
    return;
  }

  document.getElementById("lessonModalTitle").textContent = lesson.title;
  document.getElementById("lessonModalSummary").textContent = lesson.summary;
  document.getElementById("lessonModalMeta").textContent = `المدة: ${lesson.duration} | عدد التدريبات: ${lesson.quizCount} سؤال`;
  const videoContainer = document.getElementById("lessonModalVideo");
  if (lesson.videoUrl) {
    videoContainer.innerHTML = `<div class="video-wrap"><iframe src="${lesson.videoUrl}" allowfullscreen></iframe></div>`;
  } else {
    videoContainer.innerHTML = `<div class="editable-placeholder">لم يتم إرفاق رابط فيديو لهذا الدرس بعد. يمكن إضافته من لوحة الإدارة.</div>`;
  }
  document.getElementById("lessonModal").classList.add("active");
}

function closeLessonModal() {
  document.getElementById("lessonModal").classList.remove("active");
  document.getElementById("lessonModalVideo").innerHTML = "";
}

// 4. الاشتراكات والباقات وحساب التوفير التلقائي
function renderPackages() {
  const grid = document.getElementById("packagesGrid");
  const bookingSelect = document.getElementById("bookingPackage");
  if (!grid) return;

  grid.innerHTML = platformData.packages.map(pkg => {
    const savings = pkg.originalPrice > pkg.price ? pkg.originalPrice - pkg.price : 0;
    const savingsPercent = pkg.originalPrice > pkg.price ? Math.round((savings / pkg.originalPrice) * 100) : 0;

    return `
      <div class="card package-card ${pkg.featured ? "featured" : ""}">
        <div>
          <div style="display:flex; justify-content:space-between; align-items:center;">
            <span class="badge badge-free" style="background:#e0f2fe; color:#072540;">${pkg.type}</span>
            ${pkg.featured ? `<span class="badge badge-paid">الأكثر طلباً</span>` : ""}
          </div>
          <h3 style="margin-top:10px; font-size:19px; color:var(--primary-dark);">${pkg.name}</h3>
          <div class="price-row">
            <span class="price-current">${pkg.price} ريال</span>
            ${savings > 0 ? `<span class="price-old">${pkg.originalPrice} ريال</span>` : ""}
            ${savings > 0 ? `<div><span class="savings-tag">وفّر ${savings} ريال (${savingsPercent}%)</span></div>` : ""}
          </div>
          <p style="font-size:12px; color:var(--text-muted); margin-bottom:10px;">${pkg.validity} — ${pkg.note}</p>
          <ul style="padding-right:18px; font-size:13px; color:var(--text-main); margin-bottom:18px;">
            ${pkg.features.map(f => `<li style="margin-bottom:5px;">${f}</li>`).join("")}
          </ul>
        </div>
        <button class="btn ${pkg.featured ? "btn-primary" : "btn-dark"}" style="width:100%;" onclick="selectPackageForBooking('${pkg.name}')">
          اختيار الباقة وحجز موعد
        </button>
      </div>
    `;
  }).join("");

  if (bookingSelect) {
    bookingSelect.innerHTML = platformData.packages.map(p => `<option value="${p.name}">${p.name} (${p.price} ريال)</option>`).join("")
      + `<option value="استفسار عام / تحديد مستوى">استفسار عام / تحديد مستوى</option>`;
  }
}

function selectPackageForBooking(packageName) {
  const bookingSelect = document.getElementById("bookingPackage");
  if (bookingSelect) {
    const exists = Array.from(bookingSelect.options).some(opt => opt.value === packageName);
    if (!exists) {
      const opt = document.createElement("option");
      opt.value = packageName;
      opt.textContent = packageName;
      bookingSelect.appendChild(opt);
    }
    bookingSelect.value = packageName;
  }
  navigateTo("booking");
}

// 5. نظام استقبال الطلبات وحجز الحصص
function handleBookingSubmit(event) {
  event.preventDefault();
  const newReq = {
    id: "REQ-" + Math.floor(1000 + Math.random() * 9000),
    studentName: document.getElementById("bkName").value.trim(),
    stage: document.getElementById("bkStage").value,
    subject: document.getElementById("bkSubject").value,
    serviceType: document.getElementById("bkService").value,
    packageName: document.getElementById("bookingPackage").value,
    phone: document.getElementById("bkPhone").value.trim(),
    country: document.getElementById("bkCountry").value.trim(),
    bestTime: document.getElementById("bkTime").value.trim(),
    notes: document.getElementById("bkNotes").value.trim(),
    status: "جديد - بانتظار مراجعة الاستقبال",
    assignedTo: "فريق الاستقبال",
    createdAt: new Date().toISOString().slice(0, 10)
  };

  platformData.bookings.unshift(newReq);
  savePlatformData();

  const confirmBox = document.getElementById("bookingConfirmation");
  const waText = encodeURIComponent(
    `السلام عليكم أ. محمد، تم إرسال طلب حجز عبر المنصة برقم (${newReq.id}):\n` +
    `الاسم: ${newReq.studentName}\nالمرحلة: ${newReq.stage}\nالمادة: ${newReq.subject}\nالخدمة: ${newReq.serviceType}\nالباقة: ${newReq.packageName}`
  );

  confirmBox.style.display = "block";
  confirmBox.innerHTML = `
    <div style="background:#dcfce7; border:1px solid #86efac; color:#14532d; padding:16px; border-radius:12px; margin-top:16px;">
      <strong>تم استلام طلبك بنجاح! رقم الطلب المرجعي: ${newReq.id}</strong>
      <p style="font-size:14px; margin-top:6px;">تم تسجيل الطلب في نظام الإدارة وتصنيفه ضمن (${newReq.serviceType}) ليقوم فريق الاستقبال بمراجعته والتواصل معك في الوقت المحدد.</p>
      <div style="margin-top:10px;">
        <a class="btn btn-wa btn-sm" href="https://wa.me/${platformData.teacher.whatsapp}?text=${waText}" target="_blank" rel="noopener">
          إرسال نسخة فورية عبر واتساب لتسريع التأكيد
        </a>
      </div>
    </div>
  `;
  event.target.reset();
}

// 6. عجائب الفيزياء والعلماء العرب والمقالات
function renderWondersAndScientists() {
  const wondersEl = document.getElementById("wondersGrid");
  const scientistsEl = document.getElementById("scientistsGrid");
  if (wondersEl) {
    wondersEl.innerHTML = platformData.wonders.map(w => `
      <div class="card">
        <span class="badge badge-free" style="background:#fef3c7; color:#92400e;">${w.type}</span>
        <h3 style="margin-top:10px; color:var(--primary-dark);">${w.title}</h3>
        <p style="font-size:14px; color:var(--text-muted); margin-top:6px;">${w.text}</p>
      </div>
    `).join("");
  }

  if (scientistsEl) {
    scientistsEl.innerHTML = platformData.arabScientists.map(s => `
      <div class="card">
        <div style="display:flex; align-items:center; gap:14px; margin-bottom:12px;">
          <img src="${s.avatar}" alt="${s.name}" style="width:64px; height:64px; border-radius:50%; border:2px solid var(--accent);" />
          <div>
            <h3 style="color:var(--primary-dark);">${s.name}</h3>
            <span style="font-size:12px; color:var(--primary); font-weight:700;">${s.era} | ${s.field}</span>
          </div>
        </div>
        <p style="font-size:14px; margin-bottom:8px;"><strong>نبذة:</strong> ${s.bio}</p>
        <p style="font-size:14px; margin-bottom:8px;"><strong>أبرز الاكتشافات:</strong> ${s.discoveries}</p>
        <p style="font-size:12px; color:var(--text-muted);"><strong>المراجع:</strong> ${s.references}</p>
      </div>
    `).join("");
  }
}

function renderArticles() {
  const filtersEl = document.getElementById("articleFilters");
  const gridEl = document.getElementById("articlesGrid");
  if (!filtersEl || !gridEl) return;

  const categories = ["all", "المقالات التعليمية", "المقالات العلمية", "التجارب العملية", "المحاضرات المسجلة"];
  filtersEl.innerHTML = categories.map(cat => `
    <button class="filter-pill ${selectedArticleFilter === cat ? "active" : ""}" onclick="setArticleFilter('${cat}')">
      ${cat === "all" ? "الكل" : cat}
    </button>
  `).join("");

  const searchQuery = (document.getElementById("articleSearchInput")?.value || "").trim().toLowerCase();
  const filtered = platformData.articles.filter(a => {
    const matchCat = selectedArticleFilter === "all" || a.category === selectedArticleFilter;
    const matchText = !searchQuery || a.title.toLowerCase().includes(searchQuery) || a.summary.toLowerCase().includes(searchQuery);
    return matchCat && matchText;
  });

  gridEl.innerHTML = filtered.map(a => `
    <div class="card">
      <div style="display:flex; justify-content:space-between; gap:8px; margin-bottom:8px;">
        <span class="badge badge-free" style="background:#e0f2fe; color:#0369a1;">${a.category}</span>
        <span style="font-size:12px; color:#64748b;">${a.stage}</span>
      </div>
      <h3 style="color:var(--primary-dark); margin-bottom:8px;">${a.title}</h3>
      <p style="font-size:14px; color:var(--text-muted);">${a.summary}</p>
      ${a.videoUrl ? `<div class="video-wrap" style="margin-top:12px;"><iframe src="${a.videoUrl}" allowfullscreen></iframe></div>` : ""}
    </div>
  `).join("");
}

function setArticleFilter(cat) {
  selectedArticleFilter = cat;
  renderArticles();
}

// 7. لوحة تحكم الإدارة والصلاحيات
function openAdminModal() {
  const modal = document.getElementById("adminModal");
  if (!modal) return;
  modal.classList.add("active");
  renderAdminView();
}

function closeAdminModal() {
  const modal = document.getElementById("adminModal");
  if (modal) modal.classList.remove("active");
}

function handleAdminLogin(e) {
  e.preventDefault();
  const role = document.getElementById("adminRoleSelect").value;
  const pass = document.getElementById("adminPassInput").value;
  if (!pass || pass.length < 4) {
    alert("يرجى إدخال رمز الدخول التجريبي (4 أحرف أو أرقام على الأقل).");
    return;
  }
  const userObj = platformData.team.find(m => m.role === role) || platformData.team[0];
  currentAdminUser = userObj;
  renderAdminView();
}

function logoutAdmin() {
  currentAdminUser = null;
  renderAdminView();
}

function renderAdminView() {
  const loginBox = document.getElementById("adminLoginScreen");
  const dashBox = document.getElementById("adminDashboardScreen");
  if (!loginBox || !dashBox) return;

  if (!currentAdminUser) {
    loginBox.style.display = "block";
    dashBox.style.display = "none";
    return;
  }

  loginBox.style.display = "none";
  dashBox.style.display = "block";
  document.getElementById("loggedAdminInfo").textContent = `${currentAdminUser.name} — ${currentAdminUser.roleLabel}`;

  const role = currentAdminUser.role;
  document.querySelectorAll("[data-role-allow]").forEach(el => {
    const allowed = el.getAttribute("data-role-allow").split(",");
    el.style.display = allowed.includes(role) ? "" : "none";
  });

  renderAdminBookings();
  renderAdminLessons();
  renderAdminPackages();
  renderAdminTeacherForm();
  renderAdminTeam();
}

function switchAdminTab(tabId) {
  document.querySelectorAll(".admin-tab-panel").forEach(p => { p.style.display = "none"; });
  const target = document.getElementById(tabId);
  if (target) target.style.display = "block";
}

function renderAdminBookings() {
  const tbody = document.getElementById("adminBookingsBody");
  if (!tbody) return;
  tbody.innerHTML = platformData.bookings.map((b, idx) => `
    <tr>
      <td><strong>${b.id}</strong><br><small>${b.createdAt}</small></td>
      <td>${b.studentName}<br><small>${b.phone} (${b.country})</small></td>
      <td>${b.stage} - ${b.subject}<br><small>${b.serviceType} | ${b.packageName}</small></td>
      <td>
        <select class="form-control" onchange="updateBookingStatus(${idx}, this.value)">
          <option ${b.status.includes("جديد") ? "selected" : ""}>جديد - بانتظار مراجعة الاستقبال</option>
          <option ${b.status.includes("تم التواصل") ? "selected" : ""}>تم التواصل مع الطالب</option>
          <option ${b.status.includes("محول للمعلم") ? "selected" : ""}>محول للمعلم</option>
          <option ${b.status.includes("مؤكد") ? "selected" : ""}>مؤكد ومجدول</option>
        </select>
      </td>
    </tr>
  `).join("");
}

function updateBookingStatus(index, newStatus) {
  platformData.bookings[index].status = newStatus;
  savePlatformData();
}

function renderAdminLessons() {
  const wrap = document.getElementById("adminLessonsList");
  const courseSelect = document.getElementById("newLessonCourseSelect");
  if (!wrap || !courseSelect) return;

  courseSelect.innerHTML = platformData.courses.map(c => `<option value="${c.id}">${c.title}</option>`).join("");

  wrap.innerHTML = platformData.courses.map((c, cIdx) => `
    <div style="margin-bottom:14px; border:1px solid var(--border); padding:12px; border-radius:10px;">
      <strong>${c.title}</strong>
      ${c.units.map((u, uIdx) => `
        <div style="margin-top:8px; padding-right:12px;">
          <div style="font-size:13px; color:var(--primary); font-weight:700;">${u.title}</div>
          ${u.lessons.map((l, lIdx) => `
            <div style="display:flex; justify-content:space-between; align-items:center; padding:6px 0; border-bottom:1px dashed #e2e8f0;">
              <span>${l.title} (${l.duration})</span>
              <div style="display:flex; gap:6px;">
                <button class="btn btn-sm ${l.isFree ? "btn-wa" : "btn-primary"}" onclick="toggleLessonFree(${cIdx}, ${uIdx}, ${lIdx})">
                  ${l.isFree ? "مجاني (اضغط للتحويل لمدفوع)" : "مدفوع (اضغط للتحويل لمجاني)"}
                </button>
                <button class="btn btn-sm" style="background:#fee2e2; color:#991b1b;" onclick="deleteLesson(${cIdx}, ${uIdx}, ${lIdx})">حذف</button>
              </div>
            </div>
          `).join("")}
        </div>
      `).join("")}
    </div>
  `).join("");
}

function toggleLessonFree(cIdx, uIdx, lIdx) {
  const lesson = platformData.courses[cIdx].units[uIdx].lessons[lIdx];
  lesson.isFree = !lesson.isFree;
  savePlatformData();
}

function deleteLesson(cIdx, uIdx, lIdx) {
  platformData.courses[cIdx].units[uIdx].lessons.splice(lIdx, 1);
  savePlatformData();
}

function handleAddLesson(e) {
  e.preventDefault();
  const courseId = document.getElementById("newLessonCourseSelect").value;
  const unitTitle = document.getElementById("newLessonUnitTitle").value.trim();
  const title = document.getElementById("newLessonTitle").value.trim();
  const duration = document.getElementById("newLessonDuration").value.trim() || "40 دقيقة";
  const isFree = document.getElementById("newLessonFree").value === "true";
  const videoUrl = document.getElementById("newLessonVideo").value.trim();
  const summary = document.getElementById("newLessonSummary").value.trim();

  const course = platformData.courses.find(c => c.id === courseId);
  if (!course) return;

  let unit = course.units.find(u => u.title === unitTitle);
  if (!unit) {
    unit = { id: "u-" + Date.now(), title: unitTitle || "وحدة جديدة", lessons: [] };
    course.units.push(unit);
  }

  unit.lessons.push({
    id: "l-" + Date.now(),
    title,
    duration,
    isFree,
    summary,
    videoUrl,
    pdfUrl: "#",
    quizCount: 10
  });

  savePlatformData();
  e.target.reset();
  alert("تمت إضافة الدرس بنجاح وتحديث المكتبة التعليمية.");
}

function renderAdminPackages() {
  const wrap = document.getElementById("adminPackagesList");
  if (!wrap) return;
  wrap.innerHTML = platformData.packages.map((p, idx) => `
    <div style="display:grid; grid-template-columns:1.5fr 1fr 1fr 1fr; gap:8px; align-items:center; margin-bottom:10px; border-bottom:1px solid var(--border); padding-bottom:8px;">
      <input class="form-control" value="${p.name}" onchange="updatePackageField(${idx}, 'name', this.value)" />
      <input class="form-control" type="number" value="${p.price}" onchange="updatePackageField(${idx}, 'price', Number(this.value))" title="السعر الحالي" />
      <input class="form-control" type="number" value="${p.originalPrice}" onchange="updatePackageField(${idx}, 'originalPrice', Number(this.value))" title="السعر الأصلي" />
      <input class="form-control" value="${p.validity}" onchange="updatePackageField(${idx}, 'validity', this.value)" />
    </div>
  `).join("");
}

function updatePackageField(idx, field, val) {
  platformData.packages[idx][field] = val;
  savePlatformData();
}

function renderAdminTeacherForm() {
  const t = platformData.teacher;
  if (!document.getElementById("admTeacherName")) return;
  document.getElementById("admTeacherName").value = t.name;
  document.getElementById("admTeacherTitle").value = t.title;
  document.getElementById("admTeacherBio").value = t.bio;
  document.getElementById("admTeacherAvatar").value = t.avatarUrl;
  document.getElementById("admTeacherWa").value = t.whatsapp;
  document.getElementById("admTeacherAchievements").value = t.achievementsPlaceholder;
}

function handleSaveTeacherSettings(e) {
  e.preventDefault();
  platformData.teacher.name = document.getElementById("admTeacherName").value.trim();
  platformData.teacher.title = document.getElementById("admTeacherTitle").value.trim();
  platformData.teacher.bio = document.getElementById("admTeacherBio").value.trim();
  platformData.teacher.avatarUrl = document.getElementById("admTeacherAvatar").value.trim();
  platformData.teacher.whatsapp = document.getElementById("admTeacherWa").value.trim();
  platformData.teacher.achievementsPlaceholder = document.getElementById("admTeacherAchievements").value.trim();
  savePlatformData();
  alert("تم حفظ بيانات المعلم وتحديث الواجهة.");
}

function renderAdminTeam() {
  const el = document.getElementById("adminTeamList");
  if (!el) return;
  el.innerHTML = platformData.team.map(m => `
    <div style="padding:8px; border-bottom:1px solid var(--border); display:flex; justify-content:space-between;">
      <span><strong>${m.name}</strong> (${m.email})</span>
      <span class="badge badge-free">${m.roleLabel}</span>
    </div>
  `).join("");
}

// 8. الوصول السري لصفحة الإدارة عبر ?admin=1 أو اختصار Ctrl+Shift+A
function initAdminAccessByUrl() {
  const params = new URLSearchParams(window.location.search);
  const isAdminLink = params.get("admin") === "1";

  if (isAdminLink) {
    const actionsBar = document.querySelector(".topbar-actions");
    if (actionsBar && !document.getElementById("dynamicAdminBtn")) {
      const btn = document.createElement("button");
      btn.id = "dynamicAdminBtn";
      btn.className = "btn btn-outline btn-sm";
      btn.textContent = "لوحة الإدارة";
      btn.onclick = openAdminModal;
      actionsBar.appendChild(btn);
    }
    openAdminModal();
  }
}

document.addEventListener("keydown", function (event) {
  if ((event.ctrlKey || event.metaKey) && event.shiftKey && event.key.toLowerCase() === "a") {
    event.preventDefault();
    openAdminModal();
  }
});

function renderAll() {
  renderTeacherProfile();
  renderLibrary();
  renderPackages();
  renderWondersAndScientists();
  renderArticles();
}

document.addEventListener("DOMContentLoaded", function () {
  renderAll();
  initAdminAccessByUrl();
});
