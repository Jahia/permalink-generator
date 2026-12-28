import org.jahia.services.content.*
import org.jahia.api.Constants

/**
 * Sets the preferred UI language of a user. It applies from the next login.
 *
 * Params: USER_PATH (JCR path of the user), LANGUAGE (language code).
 */
def userPath = 'USER_PATH'
def language = 'LANGUAGE'

def session = JCRSessionFactory.getInstance().getCurrentSystemSession(Constants.EDIT_WORKSPACE, null, null)
session.refresh(false)
session.getNode(userPath).setProperty('preferredLanguage', language)
session.save()
println "language-set:${userPath}:${language}"
