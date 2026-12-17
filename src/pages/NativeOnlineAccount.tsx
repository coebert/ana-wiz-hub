import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { PageSection } from "@/components/layout/PageSection";
import { onlineStudy } from "@/lib/online-study";
export default function NativeOnlineAccount(){
 return <PageSection width="wide" spacing="loose" innerClassName="max-w-lg mx-auto">
 <h1 className="h1">Your AnaesthesiaCore account</h1>
 <p className="mt-3 text-muted-foreground">Create or sign in to your online AnaesthesiaCore account for AI viva coaching and online learning. Account access opens the secure online workspace; the bundled teaching library remains available without an account.</p>
 <div className="mt-6 flex flex-wrap gap-3"><Button asChild size="lg"><a href={onlineStudy.login} target="_blank" rel="noopener noreferrer">Log in online</a></Button><Button asChild variant="outline" size="lg"><a href={onlineStudy.register} target="_blank" rel="noopener noreferrer">Create account online</a></Button></div>
 <p className="mt-4 text-sm text-muted-foreground">If you used the original account, use the same verified email. The original password is not transferred. Local progress is not automatically synced by this account link.</p>
 <Button asChild variant="ghost" className="mt-5"><Link to="/revise">Continue without an account</Link></Button>
 </PageSection>
}
