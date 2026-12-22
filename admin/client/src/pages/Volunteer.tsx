import { useState } from "react";
import { useLocation } from "wouter";
import {
  CalendarDays,
  Clock3,
  MapPin,
  Sparkles,
} from "lucide-react";
import { useCommunity } from "@/contexts/CommunityContext";

const categories = ["全部", "环境保护", "邻里关爱", "文化服务"] as const;

type FilterCategory = (typeof categories)[number];

function recordLabel(status: "registered" | "completed") {
  return status === "completed" ? "已完成" : "已报名";
}

export default function Volunteer() {
  const { state, services } = useCommunity();
  const [, navigate] = useLocation();
  const [activeCategory, setActiveCategory] = useState<FilterCategory>("全部");

  const visibleServices = services.filter(
    service =>
      activeCategory === "全部" || service.category === activeCategory
  );

  return (
    <main className="community-page volunteer-page">
      <section className="service-section" aria-label="志愿服务列表">
        <div className="tabs" aria-label="服务主题筛选">
          {categories.map(category => (
            <button
              type="button"
              key={category}
              className={activeCategory === category ? "active" : ""}
              onClick={() => setActiveCategory(category)}
              aria-pressed={activeCategory === category}
            >
              {category}
            </button>
          ))}
        </div>

        {visibleServices.length > 0 ? (
          <div className="service-list">
            {visibleServices.map(service => {
              const myRecord = state.serviceRecords.find(
                record => record.serviceId === service.id
              );
              const occupied = service.enrolled + (myRecord ? 1 : 0);
              const remaining = Math.max(0, service.capacity - occupied);

              return (
                <article className="service-card" key={service.id}>
                  {service.image ? (
                    <img
                      className="service-photo"
                      src={service.image}
                      alt={`${service.title}活动照片`}
                    />
                  ) : (
                    <div
                      className="service-photo service-photo-placeholder"
                      aria-hidden="true"
                    >
                      <Sparkles size={28} />
                    </div>
                  )}
                  <div className="service-body">
                    <div className="service-card-topline">
                      <div className="service-tags">
                        <span className="tag tag-green">
                          {service.category}
                        </span>
                        {myRecord && (
                          <span
                            className={`status-pill ${
                              myRecord.status === "completed"
                                ? "is-complete"
                                : ""
                            }`}
                          >
                            {recordLabel(myRecord.status)}
                          </span>
                        )}
                      </div>
                      <span className="points-badge">
                        +{service.points} 积分
                      </span>
                    </div>

                    <h3>{service.title}</h3>
                    <p className="muted service-description">
                      {service.description}
                    </p>
                    <div className="meta">
                      <span>
                        <CalendarDays size={15} />
                        {service.time}
                      </span>
                      <span>
                        <MapPin size={15} />
                        {service.location}
                      </span>
                      <span>
                        <Clock3 size={15} />
                        {service.duration}
                      </span>
                    </div>
                    <div className="service-card-footer">
                      <span className="capacity-text">
                        剩余 {remaining} 个名额
                      </span>
                      <button
                        type="button"
                        className="card-link"
                        onClick={() => navigate(`/volunteer/${service.id}`)}
                      >
                        查看详情
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="empty-state card">
            <Sparkles size={32} />
            <h3>暂无符合条件的服务</h3>
            <p className="muted">换一个服务主题看看，或稍后再来发现新的活动。</p>
            <button
              type="button"
              className="secondary-button"
              onClick={() => setActiveCategory("全部")}
            >
              查看全部服务
            </button>
          </div>
        )}
      </section>
    </main>
  );
}
