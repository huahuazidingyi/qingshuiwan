import { Route, Switch, Link } from "wouter";
import { CommunityProvider } from "./contexts/CommunityContext";
import ErrorBoundary from "./components/ErrorBoundary";
import Shell from "./components/community/Shell";
import { PageHeader } from "./components/community/UI";
import Home from "./pages/Home";
import Volunteer from "./pages/Volunteer";
import ServiceDetail from "./pages/ServiceDetail";
import Points from "./pages/Points";
import Exchange from "./pages/Exchange";
import RewardDetail, { OrderDetail } from "./pages/RewardDetail";
import Feedback, {
  FeedbackDetail,
  FeedbackSubmit,
} from "./pages/Feedback";
import { Redirect } from "wouter";
import Profile from "./pages/Profile";
import Neighborhood from "./pages/Neighborhood";
import NeighborhoodPublish from "./pages/NeighborhoodPublish";
import Care from "./pages/Care";
import CarePublish from "./pages/CarePublish";
import Activities from "./pages/Activities";
import BannerDetail from "./pages/BannerDetail";
import ActivityDetail from "./pages/ActivityDetail";
export default function App() {
  return (
    <ErrorBoundary>
      <CommunityProvider>
        <Shell>
          <Switch>
            <Route path="/" component={Home} />
            <Route path="/banner-detail" component={BannerDetail} />
            <Route path="/volunteer" component={Volunteer} />
            <Route path="/care" component={Care} />
            <Route path="/care/publish" component={CarePublish} />
            <Route path="/neighborhood" component={Neighborhood} />
            <Route
              path="/neighborhood/publish"
              component={NeighborhoodPublish}
            />
            <Route path="/activities" component={Activities} />
            <Route path="/activities/:id">
              {params => <ActivityDetail id={params.id} />}
            </Route>
            <Route path="/volunteer/:id">
              {params => <ServiceDetail id={params.id} />}
            </Route>
            <Route path="/points" component={Points} />
            <Route path="/exchange" component={Exchange} />
            <Route path="/exchange/:id">
              {params => <RewardDetail id={params.id} />}
            </Route>
            <Route path="/feedback" component={Feedback} />
            <Route path="/feedback/submit" component={FeedbackSubmit} />
            <Route path="/feedback/:id">
              {params => <FeedbackDetail key={params.id} id={params.id} />}
            </Route>
            {/* 兼容旧的社区议事入口 */}
            <Route path="/discussion">
              <Redirect to="/feedback" />
            </Route>
            <Route path="/discussion/:id">
              {params => <Redirect to={`/feedback/${params.id}`} />}
            </Route>
            <Route path="/profile" component={Profile} />
            <Route path="/orders/:id">
              {params => <OrderDetail id={params.id} />}
            </Route>
            <Route>
              <div className="page-pad">
                <PageHeader
                  title="页面未找到"
                  subtitle="您访问的页面不存在，请返回首页"
                />
                <Link href="/" className="primary-button">
                  返回首页
                </Link>
              </div>
            </Route>
          </Switch>
        </Shell>
      </CommunityProvider>
    </ErrorBoundary>
  );
}
