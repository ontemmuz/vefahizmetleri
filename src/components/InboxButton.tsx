import { useState } from "react";
import { Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useUnreadMessageCount } from "@/hooks/useContactMessages";
import InboxDialog from "./InboxDialog";

const InboxButton = () => {
  const [open, setOpen] = useState(false);
  const { data: unreadCount = 0 } = useUnreadMessageCount();

  return (
    <>
      <Button
        variant="outline"
        className="relative"
        onClick={() => setOpen(true)}
      >
        <Mail className="mr-2 h-4 w-4" />
        Gelen Mesajlar
        {unreadCount > 0 && (
          <Badge
            variant="destructive"
            className="absolute -top-2 -right-2 h-5 min-w-[20px] flex items-center justify-center rounded-full px-1 text-xs"
          >
            {unreadCount > 99 ? "99+" : unreadCount}
          </Badge>
        )}
      </Button>

      <InboxDialog open={open} onOpenChange={setOpen} />
    </>
  );
};

export default InboxButton;
