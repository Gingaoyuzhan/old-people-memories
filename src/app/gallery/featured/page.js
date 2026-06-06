"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowLeft,
  ArrowDown,
  ArrowUp,
  Search,
  Sparkles,
  Star,
  Upload,
} from "lucide-react";
import {
  createGalleryMemory,
  fetchGalleryMemories,
  moveGalleryMemory,
  updateGalleryMemory,
} from "@/lib/api";
import Navbar from "@/components/Navbar";
import styles from "./page.module.css";

function buildExcerpt(text) {
  if (!text) {
    return "暂无内容";
  }

  return text.length > 92 ? `${text.slice(0, 92)}...` : text;
}

export default function FeaturedGalleryManagerPage() {
  const [items, setItems] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [pendingMemoryId, setPendingMemoryId] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  const [uploadForm, setUploadForm] = useState({
    title: "",
    date: "",
    year: "",
    story: "",
    tags: "",
    featured: false,
    imageFile: null,
  });
  const [previewUrl, setPreviewUrl] = useState("");
  const fileInputRef = useRef(null);

  useEffect(() => {
    let isMounted = true;

    async function loadGallery() {
      try {
        const data = await fetchGalleryMemories();

        if (!isMounted) {
          return;
        }

        setItems(data.items || []);
      } catch (error) {
        if (!isMounted) {
          return;
        }

        setErrorMessage(error.message || "载入展馆精选失败。");
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    loadGallery();

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (!uploadForm.imageFile) {
      setPreviewUrl("");
      return undefined;
    }

    const nextPreviewUrl = URL.createObjectURL(uploadForm.imageFile);
    setPreviewUrl(nextPreviewUrl);

    return () => {
      URL.revokeObjectURL(nextPreviewUrl);
    };
  }, [uploadForm.imageFile]);

  const keyword = searchTerm.trim().toLowerCase();
  const featuredItems = useMemo(
    () => items.filter((item) => item.featured),
    [items],
  );
  const candidateItems = useMemo(
    () =>
      items.filter((item) => {
        if (item.featured) {
          return false;
        }

        if (!keyword) {
          return true;
        }

        return [item.title, item.story, ...(item.tags || [])]
          .filter(Boolean)
          .join(" ")
          .toLowerCase()
          .includes(keyword);
      }),
    [items, keyword],
  );

  const updateLocalMemory = (memory) => {
    setItems((currentItems) =>
      currentItems
        .map((currentItem) => (currentItem.id === memory.id ? memory : currentItem))
        .sort((left, right) => {
          if (Boolean(left.featured) !== Boolean(right.featured)) {
            return Number(Boolean(right.featured)) - Number(Boolean(left.featured));
          }

          if (left.featured && right.featured) {
            return (left.featuredOrder ?? 9999) - (right.featuredOrder ?? 9999);
          }

          return (left.year ?? 9999) - (right.year ?? 9999);
        }),
    );
  };

  const reloadGallery = async () => {
    const data = await fetchGalleryMemories();
    setItems(data.items || []);
  };

  const handleToggleFeatured = async (memory, featured) => {
    setPendingMemoryId(memory.id);
    setErrorMessage("");
    setSuccessMessage("");

    try {
      const data = await updateGalleryMemory(memory.id, { featured });
      updateLocalMemory(data.memory);

      if (featured) {
        await reloadGallery();
      }
    } catch (error) {
      setErrorMessage(error.message || "更新精选状态失败。");
    } finally {
      setPendingMemoryId("");
    }
  };

  const handleMove = async (memoryId, direction) => {
    setPendingMemoryId(memoryId);
    setErrorMessage("");
    setSuccessMessage("");

    try {
      await moveGalleryMemory(memoryId, direction);
      await reloadGallery();
    } catch (error) {
      setErrorMessage(error.message || "调整精选顺序失败。");
    } finally {
      setPendingMemoryId("");
    }
  };

  const handleUploadFieldChange = (field, value) => {
    setUploadForm((currentForm) => ({
      ...currentForm,
      [field]: value,
    }));
  };

  const resetUploadForm = () => {
    setUploadForm({
      title: "",
      date: "",
      year: "",
      story: "",
      tags: "",
      featured: false,
      imageFile: null,
    });

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleUploadSubmit = async (event) => {
    event.preventDefault();

    if (!uploadForm.imageFile) {
      setErrorMessage("请先选择一张图片。");
      setSuccessMessage("");
      return;
    }

    setIsUploading(true);
    setErrorMessage("");
    setSuccessMessage("");

    try {
      await createGalleryMemory(uploadForm);
      await reloadGallery();
      resetUploadForm();
      setSuccessMessage("图片已上传，新的回忆已经进入展馆。");
    } catch (error) {
      setErrorMessage(error.message || "上传图片失败。");
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <>
    <Navbar />
    <main className={styles.page}>
      <div className={styles.shell}>
        <header className={styles.header}>
          <Link href="/gallery" className={styles.backButton}>
            <ArrowLeft size={18} />
            <span>返回展馆</span>
          </Link>
          <Link href="/interview/history" className={styles.primaryAction}>
            <Sparkles size={18} />
            <span>回到历史访谈</span>
          </Link>
        </header>

        <section className={styles.hero}>
          <p className={styles.kicker}>Featured Curation</p>
          <h1 className={styles.title}>展馆精选管理</h1>
          <p className={styles.subtitle}>
            在这里上传新的家庭照片、维护 3D 展馆里优先展示的回忆卡片，并手动调整它们的呈现顺序。
          </p>
        </section>

        {errorMessage ? (
          <p className={styles.errorText}>{errorMessage}</p>
        ) : null}

        {successMessage ? (
          <p className={styles.successText}>{successMessage}</p>
        ) : null}

        <section className={styles.uploadSection}>
          <div className={styles.uploadHead}>
            <div>
              <h2 className={styles.sectionTitle}>上传新图片</h2>
              <p className={styles.sectionMeta}>
                选一张家庭照片，补上标题和故事，提交后会直接生成新的展馆回忆。
              </p>
            </div>
          </div>

          <div className={styles.uploadLayout}>
            <div className={styles.previewCard}>
              {previewUrl ? (
                <Image
                  src={previewUrl}
                  alt="上传预览"
                  className={styles.previewImage}
                  width={640}
                  height={640}
                  unoptimized
                />
              ) : (
                <div className={styles.previewPlaceholder}>
                  <Upload size={28} />
                  <p>还没有选择图片</p>
                  <span>支持 PNG、JPG、WEBP、GIF，单张不超过 10MB</span>
                </div>
              )}
            </div>

            <form className={styles.uploadForm} onSubmit={handleUploadSubmit}>
              <label className={styles.fieldGroup}>
                <span className={styles.fieldLabel}>图片文件</span>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  className={styles.fileInput}
                  onChange={(event) =>
                    handleUploadFieldChange("imageFile", event.target.files?.[0] ?? null)
                  }
                />
              </label>

              <div className={styles.fieldGrid}>
                <label className={styles.fieldGroup}>
                  <span className={styles.fieldLabel}>标题</span>
                  <input
                    className={styles.textInput}
                    value={uploadForm.title}
                    onChange={(event) =>
                      handleUploadFieldChange("title", event.target.value)
                    }
                    placeholder="例如：外婆年轻时的合影"
                  />
                </label>

                <label className={styles.fieldGroup}>
                  <span className={styles.fieldLabel}>时间描述</span>
                  <input
                    className={styles.textInput}
                    value={uploadForm.date}
                    onChange={(event) =>
                      handleUploadFieldChange("date", event.target.value)
                    }
                    placeholder="例如：1986 夏"
                  />
                </label>

                <label className={styles.fieldGroup}>
                  <span className={styles.fieldLabel}>年份</span>
                  <input
                    className={styles.textInput}
                    inputMode="numeric"
                    value={uploadForm.year}
                    onChange={(event) =>
                      handleUploadFieldChange("year", event.target.value)
                    }
                    placeholder="例如：1986"
                  />
                </label>

                <label className={styles.fieldGroup}>
                  <span className={styles.fieldLabel}>标签</span>
                  <input
                    className={styles.textInput}
                    value={uploadForm.tags}
                    onChange={(event) =>
                      handleUploadFieldChange("tags", event.target.value)
                    }
                    placeholder="家庭, 老照片, 童年"
                  />
                </label>
              </div>

              <label className={styles.fieldGroup}>
                <span className={styles.fieldLabel}>故事内容</span>
                <textarea
                  className={styles.textArea}
                  value={uploadForm.story}
                  onChange={(event) =>
                    handleUploadFieldChange("story", event.target.value)
                  }
                  placeholder="这张照片背后的故事是什么？人物、时间、地点都可以写。"
                  rows={5}
                />
              </label>

              <label className={styles.checkboxRow}>
                <input
                  type="checkbox"
                  checked={uploadForm.featured}
                  onChange={(event) =>
                    handleUploadFieldChange("featured", event.target.checked)
                  }
                />
                <span>上传后直接加入精选</span>
              </label>

              <div className={styles.uploadActionRow}>
                <button
                  type="submit"
                  className={`${styles.actionButton} ${styles.primaryButton}`}
                  disabled={isUploading}
                >
                  <Upload size={16} />
                  <span>{isUploading ? "上传中..." : "上传到展馆"}</span>
                </button>
              </div>
            </form>
          </div>
        </section>

        <section className={styles.layout}>
          <div className={styles.column}>
            <div className={styles.sectionHead}>
              <div>
                <h2 className={styles.sectionTitle}>当前精选</h2>
                <p className={styles.sectionMeta}>
                  共 {featuredItems.length} 条，会直接影响展馆首页的前排展示顺序
                </p>
              </div>
            </div>

            {isLoading ? (
              <p className={styles.stateText}>正在载入精选列表...</p>
            ) : featuredItems.length === 0 ? (
              <div className={styles.emptyCard}>
                <p className={styles.emptyTitle}>还没有精选回忆</p>
                <p className={styles.emptyBody}>
                  从右侧候选回忆里加入精选，展馆首页会立即高亮显示。
                </p>
              </div>
            ) : (
              <div className={styles.cardList}>
                {featuredItems.map((item, index) => (
                  <article key={item.id} className={styles.memoryCard}>
                    <div className={styles.memoryTop}>
                      <div>
                        <p className={styles.memoryOrder}>精选第 {index + 1} 位</p>
                        <h3 className={styles.memoryTitle}>{item.title}</h3>
                      </div>
                      <span className={styles.memoryDate}>{item.date}</span>
                    </div>
                    <p className={styles.memoryStory}>{buildExcerpt(item.story)}</p>
                    <div className={styles.tagRow}>
                      {(item.tags || []).map((tag) => (
                        <span key={tag} className={styles.tag}>
                          {tag}
                        </span>
                      ))}
                    </div>
                    <div className={styles.actionRow}>
                      <button
                        type="button"
                        className={styles.actionButton}
                        onClick={() => handleMove(item.id, "up")}
                        disabled={pendingMemoryId === item.id || index === 0}
                      >
                        <ArrowUp size={16} />
                        <span>上移</span>
                      </button>
                      <button
                        type="button"
                        className={styles.actionButton}
                        onClick={() => handleMove(item.id, "down")}
                        disabled={
                          pendingMemoryId === item.id ||
                          index === featuredItems.length - 1
                        }
                      >
                        <ArrowDown size={16} />
                        <span>下移</span>
                      </button>
                      <button
                        type="button"
                        className={`${styles.actionButton} ${styles.mutedAction}`}
                        onClick={() => handleToggleFeatured(item, false)}
                        disabled={pendingMemoryId === item.id}
                      >
                        <Star size={16} />
                        <span>移出精选</span>
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>

          <div className={styles.column}>
            <div className={styles.sectionHead}>
              <div>
                <h2 className={styles.sectionTitle}>候选回忆</h2>
                <p className={styles.sectionMeta}>从全部回忆中挑选新的精选</p>
              </div>
            </div>

            <label className={styles.searchBox}>
              <Search size={16} className={styles.searchIcon} />
              <input
                className={styles.searchInput}
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                placeholder="搜索标题、故事或标签"
              />
            </label>

            {isLoading ? (
              <p className={styles.stateText}>正在载入候选回忆...</p>
            ) : candidateItems.length === 0 ? (
              <div className={styles.emptyCard}>
                <p className={styles.emptyTitle}>没有匹配的候选回忆</p>
                <p className={styles.emptyBody}>
                  可以修改搜索词，或者先在访谈里沉淀更多回忆卡片。
                </p>
              </div>
            ) : (
              <div className={styles.cardList}>
                {candidateItems.map((item) => (
                  <article key={item.id} className={styles.memoryCard}>
                    <div className={styles.memoryTop}>
                      <div>
                        <h3 className={styles.memoryTitle}>{item.title}</h3>
                      </div>
                      <span className={styles.memoryDate}>{item.date}</span>
                    </div>
                    <p className={styles.memoryStory}>{buildExcerpt(item.story)}</p>
                    <div className={styles.tagRow}>
                      {(item.tags || []).map((tag) => (
                        <span key={tag} className={styles.tag}>
                          {tag}
                        </span>
                      ))}
                    </div>
                    <div className={styles.actionRow}>
                      <button
                        type="button"
                        className={`${styles.actionButton} ${styles.primaryButton}`}
                        onClick={() => handleToggleFeatured(item, true)}
                        disabled={pendingMemoryId === item.id}
                      >
                        <Star size={16} />
                        <span>加入精选</span>
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
    </main>
    </>
  );
}
