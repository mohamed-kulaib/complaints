// Discard the obsolete URL fragment locally. No code, API request, or referrer is sent.
if(location.hash){history.replaceState(null,'',location.pathname+location.search);}
