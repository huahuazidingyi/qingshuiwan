import { useEffect, useState } from "react";
import { Link } from "wouter";
import {
  ArrowUpRight,
  ArrowRight,
  HeartHandshake,
  HandHeart,
  MessageCircle,
  CalendarHeart,
  Gift,
  Mailbox,
  ChevronRight,
  Leaf,
  CheckCircle2,
} from "lucide-react";
import { assets } from "@/lib/assets";
import { useCommunity } from "@/contexts/CommunityContext";
import {
  ServiceCard,
  SectionHeading,
} from "@/components/community/UI";
export default function Home() {
  const { state, services, bannerArticles } = useCommunity();
  const banners = bannerArticles;
  const [bannerIndex, setBannerIndex] = useState(0);

  // 自动轮播，数据变化或索引越界时回到第一篇。
  useEffect(() => {
    if (banners.length <= 1) return;
    const timer = setInterval(
      () => setBannerIndex(i => (i + 1) % banners.length),
      4500
    );
    return () => clearInterval(timer);
  }, [banners.length]);

  useEffect(() => {
    if (bannerIndex >= banners.length) setBannerIndex(0);
  }, [bannerIndex, banners.length]);

  const banner = banners[bannerIndex] ?? bannerArticles[0];
  return (
    <div className="home-page">
      <div className="community-banner banner-slider">
        <Link
          href={`/banner-detail?id=${banner.id}`}
          className="banner-slide"
          aria-label={banner.title}
        >
          <img src={banner.cover || assets.hero} alt="共建社区宣传图" />
          <div className="banner-slide-text">
            <span>
              <Leaf size={12} />
              共建清水湾
            </span>
            <h2>{banner.title || "共建清水湾"}</h2>
            <p>
              查看文章
              <ArrowRight size={13} />
            </p>
          </div>
        </Link>
        {banners.length > 1 && (
          <div className="banner-dots" role="tablist" aria-label="轮播切换">
            {banners.map((item, index) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={index === bannerIndex}
                aria-label={`第 ${index + 1} 张：${item.title}`}
                className={index === bannerIndex ? "active" : ""}
                onClick={() => setBannerIndex(index)}
              />
            ))}
          </div>
        )}
      </div>
      <div className="quick-links">
        <Link href="/care">
          <span className="quick-icon mint">
            <HeartHandshake size={27} strokeWidth={1.7} />
          </span>
          <strong>乐龄服务</strong>
        </Link>
        <Link href="/neighborhood">
          <span className="quick-icon sky">
            <MessageCircle size={27} strokeWidth={1.7} />
          </span>
          <strong>邻里动态</strong>
        </Link>
        <Link href="/activities">
          <span className="quick-icon teal">
            <CalendarHeart size={27} strokeWidth={1.7} />
          </span>
          <strong>社区活动</strong>
        </Link>
        <Link href="/volunteer">
          <span className="quick-icon mint">
            <HandHeart size={27} strokeWidth={1.7} />
          </span>
          <strong>志愿服务</strong>
        </Link>
        <Link href="/exchange">
          <span className="quick-icon sky">
            <Gift size={27} strokeWidth={1.7} />
          </span>
          <strong>积分通兑</strong>
        </Link>
        <Link href="/feedback/submit">
          <span className="quick-icon teal">
            <Mailbox size={27} strokeWidth={1.7} />
          </span>
          <strong>意见反馈</strong>
        </Link>
      </div>
      <Link href="/points" className="points-home-card">
        <div className="points-card-top">
          <span>
            我的社区积分<small>统一积分账户</small>
          </span>
          <ArrowUpRight size={20} />
        </div>
        <div className="points-number">
          {state.balance.toLocaleString()}
          <small>积分</small>
          <span>
            查看明细
            <ChevronRight size={13} />
          </span>
        </div>
        <div className="points-card-footer">
          <span>
            <CheckCircle2 size={13} />
            全社区通用
          </span>
          <span>每一份付出，都值得被看见</span>
        </div>
        <div className="points-rings" />
      </Link>
      <SectionHeading title="身边的志愿服务" to="/volunteer" />
      {services.slice(0, 2).map(service => (
        <ServiceCard key={service.id} service={service} />
      ))}
      <div className="earn-hint">
        <Leaf size={13} />
        参与志愿服务，经确认后获得相应积分
      </div>
      <SectionHeading
        title="邻里互助需求"
        to="/care"
        linkText="去帮忙"
      />
      {state.needs
        .filter(need => need.status === "待响应" || need.status === "处理中")
        .slice(0, 2)
        .map(need => (
          <Link href="/care" className="home-need" key={need.id}>
            <span className={`tag ${need.category === "家电维修" ? "tag-orange" : "tag-green"}`}>
              {need.category}
            </span>
            <div>
              <h3>{need.title}</h3>
              <p className="muted">{need.expectTime}</p>
            </div>
            <span className="points-badge">+{need.points}</span>
          </Link>
        ))}
      <SectionHeading title="邻里新鲜事" to="/neighborhood" />
      {state.posts
        .filter(post => post.status === "已发布")
        .slice(0, 2)
        .map(post => (
          <Link href="/neighborhood" className="home-post" key={post.id}>
            {post.image && <img src={post.image} alt={`${post.author}的分享`} />}
            <div>
              <strong>{post.author}</strong>
              <p>{post.content}</p>
              <span className="muted">
                {post.likes} 赞 · {post.comments.filter(c => c.status === "已发布").length} 评论
              </span>
            </div>
          </Link>
        ))}
    </div>
  );
}
